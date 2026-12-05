import React, {
  useMemo,
  useRef,
  useState,
  useEffect,
  useCallback,
} from "react";
import DataTable, { type DataTableRef } from "datatables.net-react";
import DT from "datatables.net-dt";
import "datatables.net-dt/css/dataTables.dataTables.css";
import { Eye, Search, Filter, ChevronDown } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { StokAdjustment } from "@/types/stokAdjustment";
import { formatMovementDateTime } from "@/utils/stokMovementHelpers";
import {
  formatAdjustmentDiff,
  getAdjustmentBadgeClass,
  getAdjustmentDirection,
} from "@/utils/stokAdjustmentHelpers";

// eslint-disable-next-line react-hooks/rules-of-hooks
DataTable.use(DT);

interface StokAdjustmentTableProps {
  adjustments: StokAdjustment[];
  onDetail: (adjustment: StokAdjustment) => void;
  onOpenFilter?: () => void;
  activeFilterCount?: number;
}

export const StokAdjustmentTable: React.FC<StokAdjustmentTableProps> = ({
  adjustments,
  onDetail,
  onOpenFilter,
  activeFilterCount = 0,
}) => {
  const { t, currentLanguage } = useTranslation();
  const dtRef = useRef<DataTableRef>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [mobilePage, setMobilePage] = useState(1);
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  const toggleRow = (id: number) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    setMobilePage(1);
    dtRef.current?.dt()?.search(query).draw();
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const size = Number(e.target.value);
    setPageSize(size);
    setMobilePage(1);
    dtRef.current?.dt()?.page.len(size).draw();
  };

  useEffect(() => {
    if (searchQuery) {
      dtRef.current?.dt()?.search(searchQuery).draw();
    }
  }, [adjustments, searchQuery]);

  const renderDiffBadge = useCallback(
    (row: StokAdjustment) => {
      const dir = getAdjustmentDirection(row.qty);
      const diffText = formatAdjustmentDiff(row.qty, currentLanguage);
      const unitLabel = row.Unit?.short_name || row.Unit?.unit_code || "";
      return (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold tabular-nums border ${getAdjustmentBadgeClass(
            dir,
          )}`}
        >
          {diffText} {unitLabel}
        </span>
      );
    },
    [currentLanguage],
  );

  const columns = useMemo(() => {
    return [
      {
        title: t.stokAdjustments.colNo,
        data: null,
        orderable: false,
        width: "48px",
      },
      {
        title: t.stokAdjustments.colDate,
        data: "adjustment_date",
      },
      {
        title: t.stokAdjustments.colIngredient,
        data: (row: StokAdjustment) =>
          `${row.Ingredient?.ingre_name ?? ""} ${row.Ingredient?.ingre_code ?? ""}`,
      },
      {
        title: t.stokAdjustments.colWarehouseOutlet,
        data: (row: StokAdjustment) =>
          `${row.Wirehouse?.wirehouse_name ?? ""} ${row.Outlet?.outlet_name ?? ""}`,
      },
      {
        title: t.stokAdjustments.colDiffQty,
        data: "qty",
      },
      {
        title: t.stokAdjustments.colReason,
        data: "reason",
      },
      {
        title: t.stokAdjustments.colUser,
        data: (row: StokAdjustment) =>
          `${row.Users?.name ?? ""} ${row.Users?.username ?? ""}`,
      },
      {
        title: t.stokAdjustments.colActions,
        data: null,
        orderable: false,
        className: "dt-right",
      },
    ];
  }, [t]);

  const slots = useMemo(() => {
    return {
      0: (_data: unknown, row: StokAdjustment) => {
        const rowNumber = adjustments.indexOf(row) + 1;
        return (
          <span className="font-mono text-xs font-medium text-muted-foreground">
            {rowNumber > 0 ? rowNumber : 1}
          </span>
        );
      },
      1: (_data: unknown, row: StokAdjustment) => (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {formatMovementDateTime(row.adjustment_date, currentLanguage)}
        </span>
      ),
      2: (_data: unknown, row: StokAdjustment) => (
        <div className="flex flex-col">
          <span className="font-semibold text-xs text-foreground tracking-tight">
            {row.Ingredient?.ingre_name || `Ingredient #${row.ingredient_id}`}
          </span>
          {row.Ingredient?.ingre_code && (
            <span className="text-[11px] font-mono text-muted-foreground">
              {row.Ingredient.ingre_code}
            </span>
          )}
        </div>
      ),
      3: (_data: unknown, row: StokAdjustment) => (
        <div className="flex flex-col">
          <span className="text-xs font-medium text-foreground/90">
            {row.Wirehouse?.wirehouse_name || `Warehouse #${row.wirehouse_id}`}
          </span>
          {row.Outlet?.outlet_name && (
            <span className="text-[11px] text-muted-foreground">
              {row.Outlet.outlet_name}
            </span>
          )}
        </div>
      ),
      4: (_data: unknown, row: StokAdjustment) => renderDiffBadge(row),
      5: (_data: unknown, row: StokAdjustment) => (
        <span
          className="text-xs text-muted-foreground line-clamp-2 max-w-[220px]"
          title={row.reason}
        >
          {row.reason}
        </span>
      ),
      6: (_data: unknown, row: StokAdjustment) => (
        <span className="text-xs text-muted-foreground">
          {row.Users?.name || `#${row.created_by}`}
        </span>
      ),
      7: (_data: unknown, row: StokAdjustment) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onDetail(row)}
            title={t.stokAdjustments.detailTitle}
            className="flex items-center justify-center w-8 h-8 rounded-lg border border-border/70 bg-card hover:bg-accent text-muted-foreground hover:text-foreground transition-all shadow-2xs cursor-pointer"
            aria-label="Detail"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    };
  }, [adjustments, currentLanguage, onDetail, renderDiffBadge, t]);

  const options = useMemo(() => {
    return {
      responsive: true,
      pageLength: pageSize,
      order: [[0, "asc"] as [number, "asc"]],
      layout: {
        topStart: null,
        topEnd: null,
        bottomStart: "info",
        bottomEnd: "paging",
      },
      language: {
        info:
          currentLanguage === "id"
            ? "Menampilkan _START_ sampai _END_ dari _TOTAL_ penyesuaian"
            : "Showing _START_ to _END_ of _TOTAL_ adjustments",
        infoEmpty:
          currentLanguage === "id"
            ? "Tidak ada data penyesuaian stok"
            : "No stock adjustments available",
        infoFiltered:
          currentLanguage === "id"
            ? "(disaring dari _MAX_ total data)"
            : "(filtered from _MAX_ total entries)",
        zeroRecords: t.stokAdjustments.emptyTitle,
        emptyTable: t.stokAdjustments.emptyDesc,
      },
    };
  }, [currentLanguage, pageSize, t]);

  const mobileFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return adjustments;
    return adjustments.filter((item) => {
      const ingName = item.Ingredient?.ingre_name?.toLowerCase() ?? "";
      const ingCode = item.Ingredient?.ingre_code?.toLowerCase() ?? "";
      const whName = item.Wirehouse?.wirehouse_name?.toLowerCase() ?? "";
      const reason = item.reason?.toLowerCase() ?? "";
      const user = item.Users?.name?.toLowerCase() ?? "";
      return (
        ingName.includes(q) ||
        ingCode.includes(q) ||
        whName.includes(q) ||
        reason.includes(q) ||
        user.includes(q)
      );
    });
  }, [adjustments, searchQuery]);

  const mobileTotalPages = Math.max(
    1,
    Math.ceil(mobileFiltered.length / pageSize),
  );
  const mobileSlice = useMemo(() => {
    const start = (mobilePage - 1) * pageSize;
    return mobileFiltered.slice(start, start + pageSize);
  }, [mobileFiltered, mobilePage, pageSize]);

  return (
    <div className="rounded-2xl border border-border/70 bg-card/80 backdrop-blur-xs shadow-xs overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 border-b border-border/60">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{currentLanguage === "id" ? "Tampilkan" : "Show"}</span>
          <select
            value={pageSize}
            onChange={handlePageSizeChange}
            className="h-8 px-2.5 rounded-lg border border-border/70 bg-background text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            {[10, 25, 50, 100].map((len) => (
              <option key={len} value={len}>
                {len}
              </option>
            ))}
          </select>
          <span>{currentLanguage === "id" ? "entri" : "entries"}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder={t.stokAdjustments.searchPlaceholder}
              className="w-full h-9 pl-8 pr-3 rounded-xl border border-border/70 bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          {onOpenFilter && (
            <button
              type="button"
              onClick={onOpenFilter}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                activeFilterCount > 0
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border/70 bg-background text-foreground hover:bg-muted/60"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{t.stokAdjustments.filterButton}</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                  {activeFilterCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Desktop DataTable */}
      <div className="hidden md:block p-4 overflow-x-auto">
        <DataTable
          ref={dtRef}
          data={adjustments}
          columns={columns}
          options={options}
          slots={slots}
          className="display w-full text-left border-collapse"
        />
      </div>

      {/* Mobile Accordion */}
      <div className="md:hidden divide-y divide-border/50">
        {mobileSlice.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <p className="text-sm font-semibold text-foreground">
              {t.stokAdjustments.emptyTitle}
            </p>
            <p className="text-xs text-muted-foreground">
              {t.stokAdjustments.emptyDesc}
            </p>
          </div>
        ) : (
          mobileSlice.map((item) => {
            const isExpanded = expandedRows.has(item.id_stok_adjustment);
            return (
              <div key={item.id_stok_adjustment} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleRow(item.id_stok_adjustment)}
                    className="flex items-start gap-2 text-left flex-1 cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-4 h-4 mt-0.5 text-muted-foreground transition-transform ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        {item.Ingredient?.ingre_name ||
                          `Ingredient #${item.ingredient_id}`}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {item.Wirehouse?.wirehouse_name ||
                          `Warehouse #${item.wirehouse_id}`}{" "}
                        •{" "}
                        {formatMovementDateTime(
                          item.adjustment_date,
                          currentLanguage,
                        )}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2">
                    {renderDiffBadge(item)}
                    <button
                      type="button"
                      onClick={() => onDetail(item)}
                      className="flex items-center justify-center w-8 h-8 rounded-lg border border-border/70 bg-card text-muted-foreground hover:text-foreground cursor-pointer"
                      aria-label="Detail"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="pl-6 pt-2 space-y-1 text-xs border-t border-border/40">
                    <p className="text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {t.stokAdjustments.colReason}:{" "}
                      </span>
                      {item.reason}
                    </p>
                    <p className="text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {t.stokAdjustments.colUser}:{" "}
                      </span>
                      {item.Users?.name || `#${item.created_by}`}
                    </p>
                  </div>
                )}
              </div>
            );
          })
        )}

        {mobileFiltered.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 text-xs text-muted-foreground bg-muted/20">
            <span>
              {mobilePage} / {mobileTotalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={mobilePage <= 1}
                onClick={() => setMobilePage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded-lg border border-border/70 bg-background disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={mobilePage >= mobileTotalPages}
                onClick={() =>
                  setMobilePage((p) => Math.min(mobileTotalPages, p + 1))
                }
                className="px-2.5 py-1 rounded-lg border border-border/70 bg-background disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
