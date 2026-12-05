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
import { Eye, Search, Filter, ChevronDown, ArrowRight } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { StokMovement } from "@/types/stokMovement";
import type { Unit } from "@/types/ingredient";
import {
  formatMovementDateTime,
  formatWarehouseRoute,
  getMovementTypeBadgeClass,
  getReferenceTypeLabel,
  parseDecimal,
} from "@/utils/stokMovementHelpers";

// eslint-disable-next-line react-hooks/rules-of-hooks
DataTable.use(DT);

interface StokMovementTableProps {
  movements: StokMovement[];
  units: Unit[];
  onDetail: (movement: StokMovement) => void;
  onOpenFilter?: () => void;
  activeFilterCount?: number;
}

export const StokMovementTable: React.FC<StokMovementTableProps> = ({
  movements,
  units,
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

  const unitMap = useMemo(() => {
    const map = new Map<number, Unit>();
    units.forEach((u) => {
      map.set(u.id_unit, u);
    });
    return map;
  }, [units]);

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
  }, [movements, searchQuery]);

  const renderQtyDisplay = useCallback(
    (row: StokMovement) => {
      const qtyVal = parseDecimal(row.qty);
      const unitObj = row.Ingredient?.unit_id
        ? unitMap.get(row.Ingredient.unit_id)
        : undefined;
      const unitLabel = unitObj?.short_name || unitObj?.unit_code || "";

      const prefix =
        row.movement_type === "in"
          ? "+"
          : row.movement_type === "out"
            ? "-"
            : "";

      const colorClass =
        row.movement_type === "in"
          ? "text-emerald-600 dark:text-emerald-400"
          : row.movement_type === "out"
            ? "text-destructive"
            : row.movement_type === "transfer"
              ? "text-blue-600 dark:text-blue-400"
              : "text-amber-600 dark:text-amber-400";

      return (
        <span className={`text-xs font-bold tabular-nums ${colorClass}`}>
          {prefix}
          {qtyVal.toLocaleString(
            currentLanguage === "id" ? "id-ID" : "en-US",
          )}{" "}
          {unitLabel}
        </span>
      );
    },
    [currentLanguage, unitMap],
  );

  const columns = useMemo(() => {
    return [
      {
        title: t.stokMovements.colNo,
        data: null,
        orderable: false,
        width: "48px",
      },
      {
        title: t.stokMovements.colDate,
        data: "movement_date",
      },
      {
        title: t.stokMovements.colIngredient,
        data: (row: StokMovement) =>
          `${row.Ingredient?.ingre_name ?? ""} ${row.Ingredient?.ingre_code ?? ""}`,
      },
      {
        title: t.stokMovements.colType,
        data: "movement_type",
      },
      {
        title: t.stokMovements.colRoute,
        data: (row: StokMovement) =>
          `${row.WarehousesFrom?.wirehouse_name ?? ""} ${row.WarehousesTo?.wirehouse_name ?? ""}`,
      },
      {
        title: t.stokMovements.colReference,
        data: (row: StokMovement) =>
          `${row.reference_type ?? ""} ${row.reference_id ?? ""}`,
      },
      {
        title: t.stokMovements.colQty,
        data: "qty",
      },
      {
        title: t.stokMovements.colUser,
        data: (row: StokMovement) =>
          `${row.CreateBy?.name ?? ""} ${row.CreateBy?.username ?? ""}`,
      },
      {
        title: t.stokMovements.colActions,
        data: null,
        orderable: false,
        className: "dt-right",
      },
    ];
  }, [t]);

  const slots = useMemo(() => {
    return {
      0: (_data: unknown, row: StokMovement) => {
        const rowNumber = movements.indexOf(row) + 1;
        return (
          <span className="font-mono text-xs font-medium text-muted-foreground">
            {rowNumber > 0 ? rowNumber : 1}
          </span>
        );
      },
      1: (_data: unknown, row: StokMovement) => (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {formatMovementDateTime(row.movement_date, currentLanguage)}
        </span>
      ),
      2: (_data: unknown, row: StokMovement) => (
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
      3: (_data: unknown, row: StokMovement) => (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase border ${getMovementTypeBadgeClass(
            row.movement_type,
          )}`}
        >
          {row.movement_type}
        </span>
      ),
      4: (_data: unknown, row: StokMovement) => {
        const { fromLabel, toLabel } = formatWarehouseRoute(row);
        return (
          <div className="flex items-center gap-1.5 text-xs text-foreground/90">
            <span className="truncate max-w-[110px]" title={fromLabel}>
              {fromLabel}
            </span>
            <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
            <span className="truncate max-w-[110px]" title={toLabel}>
              {toLabel}
            </span>
          </div>
        );
      },
      5: (_data: unknown, row: StokMovement) => (
        <div className="flex flex-col">
          <span className="text-xs font-medium text-foreground">
            {getReferenceTypeLabel(row.reference_type, currentLanguage)}
          </span>
          {row.reference_id && (
            <span className="text-[11px] font-mono text-muted-foreground">
              #{row.reference_id}
            </span>
          )}
        </div>
      ),
      6: (_data: unknown, row: StokMovement) => renderQtyDisplay(row),
      7: (_data: unknown, row: StokMovement) => (
        <span className="text-xs text-muted-foreground">
          {row.CreateBy?.name || `#${row.created_by}`}
        </span>
      ),
      8: (_data: unknown, row: StokMovement) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onDetail(row)}
            title={t.stokMovements.detailTitle}
            className="flex items-center justify-center w-8 h-8 rounded-lg border border-border/70 bg-card hover:bg-accent text-muted-foreground hover:text-foreground transition-all shadow-2xs cursor-pointer"
            aria-label="Detail"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    };
  }, [currentLanguage, movements, onDetail, renderQtyDisplay, t]);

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
            ? "Menampilkan _START_ sampai _END_ dari _TOTAL_ log mutasi"
            : "Showing _START_ to _END_ of _TOTAL_ movement logs",
        infoEmpty:
          currentLanguage === "id"
            ? "Tidak ada data pergerakan stok"
            : "No stock movements available",
        infoFiltered:
          currentLanguage === "id"
            ? "(disaring dari _MAX_ total data)"
            : "(filtered from _MAX_ total entries)",
        zeroRecords: t.stokMovements.emptyTitle,
        emptyTable: t.stokMovements.emptyDesc,
      },
    };
  }, [currentLanguage, pageSize, t]);

  const mobileFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return movements;
    return movements.filter((item) => {
      const ingName = item.Ingredient?.ingre_name?.toLowerCase() ?? "";
      const ingCode = item.Ingredient?.ingre_code?.toLowerCase() ?? "";
      const whFrom = item.WarehousesFrom?.wirehouse_name?.toLowerCase() ?? "";
      const whTo = item.WarehousesTo?.wirehouse_name?.toLowerCase() ?? "";
      const refLabel = getReferenceTypeLabel(
        item.reference_type,
        currentLanguage,
      ).toLowerCase();
      const user = item.CreateBy?.name?.toLowerCase() ?? "";
      return (
        ingName.includes(q) ||
        ingCode.includes(q) ||
        whFrom.includes(q) ||
        whTo.includes(q) ||
        refLabel.includes(q) ||
        user.includes(q)
      );
    });
  }, [currentLanguage, movements, searchQuery]);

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
      {/* Toolbar */}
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
              placeholder={t.stokMovements.searchPlaceholder}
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
              <span>{t.stokMovements.filterButton}</span>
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
          data={movements}
          columns={columns}
          options={options}
          slots={slots}
          className="display w-full text-left border-collapse"
        />
      </div>

      {/* Mobile Accordion Cards */}
      <div className="md:hidden divide-y divide-border/50">
        {mobileSlice.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <p className="text-sm font-semibold text-foreground">
              {t.stokMovements.emptyTitle}
            </p>
            <p className="text-xs text-muted-foreground">
              {t.stokMovements.emptyDesc}
            </p>
          </div>
        ) : (
          mobileSlice.map((item) => {
            const isExpanded = expandedRows.has(item.id_stok_movement);
            const { fromLabel, toLabel } = formatWarehouseRoute(item);
            return (
              <div key={item.id_stok_movement} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleRow(item.id_stok_movement)}
                    className="flex items-start gap-2 text-left flex-1 cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-4 h-4 mt-0.5 text-muted-foreground transition-transform ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold uppercase border ${getMovementTypeBadgeClass(
                            item.movement_type,
                          )}`}
                        >
                          {item.movement_type}
                        </span>
                        <p className="text-xs font-semibold text-foreground">
                          {item.Ingredient?.ingre_name ||
                            `Ingredient #${item.ingredient_id}`}
                        </p>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {formatMovementDateTime(
                          item.movement_date,
                          currentLanguage,
                        )}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2">
                    {renderQtyDisplay(item)}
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
                  <div className="pl-6 pt-2 grid grid-cols-2 gap-2 text-xs border-t border-border/40">
                    <div>
                      <span className="text-[11px] text-muted-foreground block">
                        {t.stokMovements.colRoute}
                      </span>
                      <span className="font-medium text-foreground">
                        {fromLabel} → {toLabel}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-muted-foreground block">
                        {t.stokMovements.colReference}
                      </span>
                      <span className="font-medium text-foreground">
                        {getReferenceTypeLabel(
                          item.reference_type,
                          currentLanguage,
                        )}
                        {item.reference_id ? ` #${item.reference_id}` : ""}
                      </span>
                    </div>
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
