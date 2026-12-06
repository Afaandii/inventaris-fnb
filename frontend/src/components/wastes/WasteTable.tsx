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
import type { Waste } from "@/types/waste";
import { formatMovementDateTime, parseDecimal } from "@/utils/stokMovementHelpers";
import { getWasteEstimatedLoss } from "@/utils/wasteHelpers";

// eslint-disable-next-line react-hooks/rules-of-hooks
DataTable.use(DT);

interface WasteTableProps {
  wastes: Waste[];
  onDetail: (waste: Waste) => void;
  onOpenFilter?: () => void;
  activeFilterCount?: number;
}

export const WasteTable: React.FC<WasteTableProps> = ({
  wastes,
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
  }, [wastes, searchQuery]);

  const formatCurrency = useCallback(
    (val: number) =>
      new Intl.NumberFormat(currentLanguage === "id" ? "id-ID" : "en-US", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
      }).format(val),
    [currentLanguage],
  );

  const columns = useMemo(() => {
    return [
      {
        title: t.wastes.colNo,
        data: null,
        orderable: false,
        width: "48px",
      },
      {
        title: t.wastes.colDate,
        data: "waste_date",
      },
      {
        title: t.wastes.colIngredient,
        data: (row: Waste) =>
          `${row.Ingredient?.ingre_name ?? ""} ${row.Ingredient?.ingre_code ?? ""}`,
      },
      {
        title: t.wastes.colWarehouseOutlet,
        data: (row: Waste) =>
          `${row.Wirehouse?.wirehouse_name ?? ""} ${row.Outlet?.outlet_name ?? ""}`,
      },
      {
        title: t.wastes.colQty,
        data: "qty",
      },
      {
        title: t.wastes.colEstLoss,
        data: (row: Waste) => getWasteEstimatedLoss(row),
      },
      {
        title: t.wastes.colReason,
        data: "reason",
      },
      {
        title: t.wastes.colUser,
        data: (row: Waste) => row.CreatedByWas?.name ?? "",
      },
      {
        title: t.wastes.colActions,
        data: null,
        orderable: false,
        className: "dt-right",
      },
    ];
  }, [t]);

  const slots = useMemo(() => {
    return {
      0: (_data: unknown, row: Waste) => {
        const rowNumber = wastes.indexOf(row) + 1;
        return (
          <span className="font-mono text-xs font-medium text-muted-foreground">
            {rowNumber > 0 ? rowNumber : 1}
          </span>
        );
      },
      1: (_data: unknown, row: Waste) => (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {formatMovementDateTime(row.waste_date, currentLanguage)}
        </span>
      ),
      2: (_data: unknown, row: Waste) => (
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
      3: (_data: unknown, row: Waste) => (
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
      4: (_data: unknown, row: Waste) => {
        const unitLabel = row.Unit?.short_name || row.Unit?.unit_code || "";
        const qtyVal = parseDecimal(row.qty);
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold tabular-nums bg-destructive/10 text-destructive border border-destructive/20">
            -{qtyVal.toLocaleString(currentLanguage === "id" ? "id-ID" : "en-US")}{" "}
            {unitLabel}
          </span>
        );
      },
      5: (_data: unknown, row: Waste) => (
        <span className="text-xs font-semibold text-foreground tabular-nums">
          {formatCurrency(getWasteEstimatedLoss(row))}
        </span>
      ),
      6: (_data: unknown, row: Waste) => (
        <span
          className="text-xs text-muted-foreground line-clamp-2 max-w-[200px]"
          title={row.reason}
        >
          {row.reason}
        </span>
      ),
      7: (_data: unknown, row: Waste) => (
        <span className="text-xs text-muted-foreground">
          {row.CreatedByWas?.name || `#${row.created_by}`}
        </span>
      ),
      8: (_data: unknown, row: Waste) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onDetail(row)}
            title={t.wastes.detailTitle}
            className="flex items-center justify-center w-8 h-8 rounded-lg border border-border/70 bg-card hover:bg-accent text-muted-foreground hover:text-foreground transition-all shadow-2xs cursor-pointer"
            aria-label="Detail"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    };
  }, [currentLanguage, formatCurrency, onDetail, t, wastes]);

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
            ? "Menampilkan _START_ sampai _END_ dari _TOTAL_ catatan waste"
            : "Showing _START_ to _END_ of _TOTAL_ waste records",
        infoEmpty:
          currentLanguage === "id"
            ? "Tidak ada data waste"
            : "No waste records available",
        infoFiltered:
          currentLanguage === "id"
            ? "(disaring dari _MAX_ total data)"
            : "(filtered from _MAX_ total entries)",
        zeroRecords: t.wastes.emptyTitle,
        emptyTable: t.wastes.emptyDesc,
      },
    };
  }, [currentLanguage, pageSize, t]);

  const mobileFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return wastes;
    return wastes.filter((item) => {
      const ingName = item.Ingredient?.ingre_name?.toLowerCase() ?? "";
      const ingCode = item.Ingredient?.ingre_code?.toLowerCase() ?? "";
      const whName = item.Wirehouse?.wirehouse_name?.toLowerCase() ?? "";
      const reason = item.reason?.toLowerCase() ?? "";
      const user = item.CreatedByWas?.name?.toLowerCase() ?? "";
      return (
        ingName.includes(q) ||
        ingCode.includes(q) ||
        whName.includes(q) ||
        reason.includes(q) ||
        user.includes(q)
      );
    });
  }, [searchQuery, wastes]);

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
              placeholder={t.wastes.searchPlaceholder}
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
              <span>{t.wastes.filterButton}</span>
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
          data={wastes}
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
              {t.wastes.emptyTitle}
            </p>
            <p className="text-xs text-muted-foreground">
              {t.wastes.emptyDesc}
            </p>
          </div>
        ) : (
          mobileSlice.map((item) => {
            const isExpanded = expandedRows.has(item.id_waste);
            const unitLabel =
              item.Unit?.short_name || item.Unit?.unit_code || "";
            return (
              <div key={item.id_waste} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleRow(item.id_waste)}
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
                          item.waste_date,
                          currentLanguage,
                        )}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-destructive/10 text-destructive">
                      -{parseDecimal(item.qty)} {unitLabel}
                    </span>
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
                        {t.wastes.colEstLoss}:{" "}
                      </span>
                      {formatCurrency(getWasteEstimatedLoss(item))}
                    </p>
                    <p className="text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {t.wastes.colReason}:{" "}
                      </span>
                      {item.reason}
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
