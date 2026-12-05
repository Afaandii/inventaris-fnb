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
import { Eye, Search, Filter, ChevronDown, Lock } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { StokBalance } from "@/types/stokBalance";
import type { Unit } from "@/types/ingredient";
import {
  formatShortDate,
  getExpiryMeta,
  getStockLevelStatus,
} from "@/utils/stokBalanceHelpers";

// eslint-disable-next-line react-hooks/rules-of-hooks
DataTable.use(DT);

interface StokBalanceTableProps {
  balances: StokBalance[];
  units: Unit[];
  onDetail: (balance: StokBalance) => void;
  onOpenFilter?: () => void;
  activeFilterCount?: number;
}

export const StokBalanceTable: React.FC<StokBalanceTableProps> = ({
  balances,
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
  }, [balances, searchQuery]);

  const renderExpiryBadge = useCallback(
    (expireDate: string | null) => {
      const meta = getExpiryMeta(expireDate);
      if (meta.status === "no_expiry") {
        return (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40" />
            <span>{t.stokBalances.noExpiry}</span>
          </span>
        );
      }

      const dateText = formatShortDate(expireDate, currentLanguage);

      if (meta.status === "expired") {
        return (
          <div className="space-y-0.5">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-destructive/10 text-destructive">
              {t.stokBalances.expiryExpired}
            </span>
            <p className="text-[11px] text-muted-foreground">{dateText}</p>
          </div>
        );
      }

      if (meta.status === "expiring_soon") {
        const subText =
          meta.diffDays === 0
            ? t.stokBalances.expiredToday
            : t.stokBalances.daysLeft.replace("{days}", String(meta.diffDays));
        return (
          <div className="space-y-0.5">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400">
              {t.stokBalances.expirySoon} ({subText})
            </span>
            <p className="text-[11px] text-muted-foreground">{dateText}</p>
          </div>
        );
      }

      return (
        <div className="space-y-0.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>{dateText}</span>
          </span>
        </div>
      );
    },
    [currentLanguage, t],
  );

  const renderAvailableBadge = useCallback(
    (row: StokBalance) => {
      const status = getStockLevelStatus(row);
      const unitObj = row.Ingredient?.unit_id
        ? unitMap.get(row.Ingredient.unit_id)
        : undefined;
      const unitLabel = unitObj?.short_name || unitObj?.unit_code || "";

      const colorClass =
        status === "empty"
          ? "text-destructive"
          : status === "low"
            ? "text-amber-600 dark:text-amber-400"
            : "text-emerald-600 dark:text-emerald-400";

      const badgeLabel =
        status === "empty"
          ? t.stokBalances.stockEmpty
          : status === "low"
            ? t.stokBalances.stockLow
            : t.stokBalances.stockSafe;

      return (
        <div className="flex flex-col items-start gap-0.5">
          <span className={`text-xs font-bold tabular-nums ${colorClass}`}>
            {row.available_qty.toLocaleString(
              currentLanguage === "id" ? "id-ID" : "en-US",
            )}{" "}
            {unitLabel}
          </span>
          <span className="text-[10px] text-muted-foreground">{badgeLabel}</span>
        </div>
      );
    },
    [currentLanguage, t, unitMap],
  );

  const columns = useMemo(() => {
    return [
      {
        title: t.stokBalances.colNo,
        data: null,
        orderable: false,
        width: "48px",
      },
      {
        title: t.stokBalances.colIngredient,
        data: (row: StokBalance) =>
          `${row.Ingredient?.ingre_name ?? ""} ${row.Ingredient?.ingre_code ?? ""}`,
      },
      {
        title: t.stokBalances.colWarehouse,
        data: (row: StokBalance) =>
          `${row.Wirehouse?.wirehouse_name ?? ""} ${row.Wirehouse?.wirehouse_code ?? ""}`,
      },
      {
        title: t.stokBalances.colBatchNo,
        data: "batch_no",
      },
      {
        title: t.stokBalances.colExpireDate,
        data: "expire_date",
      },
      {
        title: t.stokBalances.colAvailableQty,
        data: "available_qty",
      },
      {
        title: t.stokBalances.colReservedQty,
        data: "reserved_qty",
      },
      {
        title: t.stokBalances.colActions,
        data: null,
        orderable: false,
        className: "dt-right",
      },
    ];
  }, [t]);

  const slots = useMemo(() => {
    return {
      0: (_data: unknown, row: StokBalance) => {
        const rowNumber = balances.indexOf(row) + 1;
        return (
          <span className="font-mono text-xs font-medium text-muted-foreground">
            {rowNumber > 0 ? rowNumber : 1}
          </span>
        );
      },
      1: (_data: unknown, row: StokBalance) => (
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
      2: (_data: unknown, row: StokBalance) => (
        <div className="flex flex-col">
          <span className="text-xs font-medium text-foreground/90">
            {row.Wirehouse?.wirehouse_name || `Warehouse #${row.wirehouse_id}`}
          </span>
          {row.Wirehouse?.wirehouse_code && (
            <span className="text-[11px] text-muted-foreground uppercase">
              {row.Wirehouse.wirehouse_code} • {row.Wirehouse.type}
            </span>
          )}
        </div>
      ),
      3: (_data: unknown, row: StokBalance) =>
        row.batch_no ? (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-muted/70 font-mono text-[11px] font-medium text-foreground">
            {row.batch_no}
          </span>
        ) : (
          <span className="text-xs italic text-muted-foreground">
            {t.stokBalances.nonBatch}
          </span>
        ),
      4: (_data: unknown, row: StokBalance) =>
        renderExpiryBadge(row.expire_date),
      5: (_data: unknown, row: StokBalance) => renderAvailableBadge(row),
      6: (_data: unknown, row: StokBalance) => {
        const unitObj = row.Ingredient?.unit_id
          ? unitMap.get(row.Ingredient.unit_id)
          : undefined;
        const unitLabel = unitObj?.short_name || unitObj?.unit_code || "";
        return row.reserved_qty > 0 ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 tabular-nums">
            <Lock className="w-3 h-3" />
            <span>
              {row.reserved_qty.toLocaleString(
                currentLanguage === "id" ? "id-ID" : "en-US",
              )}{" "}
              {unitLabel}
            </span>
          </span>
        ) : (
          <span className="text-xs text-muted-foreground tabular-nums">0</span>
        );
      },
      7: (_data: unknown, row: StokBalance) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onDetail(row)}
            title={t.stokBalances.detailTitle}
            className="flex items-center justify-center w-8 h-8 rounded-lg border border-border/70 bg-card hover:bg-accent text-muted-foreground hover:text-foreground transition-all shadow-2xs cursor-pointer"
            aria-label="Detail"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    };
  }, [
    balances,
    currentLanguage,
    onDetail,
    renderAvailableBadge,
    renderExpiryBadge,
    t,
    unitMap,
  ]);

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
            ? "Menampilkan _START_ sampai _END_ dari _TOTAL_ batch stok"
            : "Showing _START_ to _END_ of _TOTAL_ stock batches",
        infoEmpty:
          currentLanguage === "id"
            ? "Tidak ada data saldo stok"
            : "No stock balances available",
        infoFiltered:
          currentLanguage === "id"
            ? "(disaring dari _MAX_ total data)"
            : "(filtered from _MAX_ total entries)",
        zeroRecords: t.stokBalances.emptyTitle,
        emptyTable: t.stokBalances.emptyDesc,
      },
    };
  }, [currentLanguage, pageSize, t]);

  // Mobile filtered & paginated list
  const mobileFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return balances;
    return balances.filter((item) => {
      const ingName = item.Ingredient?.ingre_name?.toLowerCase() ?? "";
      const ingCode = item.Ingredient?.ingre_code?.toLowerCase() ?? "";
      const whName = item.Wirehouse?.wirehouse_name?.toLowerCase() ?? "";
      const batch = item.batch_no?.toLowerCase() ?? "";
      return (
        ingName.includes(q) ||
        ingCode.includes(q) ||
        whName.includes(q) ||
        batch.includes(q)
      );
    });
  }, [balances, searchQuery]);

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
      {/* Table Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 border-b border-border/60">
        {/* Page Length Selector */}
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

        {/* Search & Filter */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder={t.stokBalances.searchPlaceholder}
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
              <span>{t.stokBalances.filterButton}</span>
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
          data={balances}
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
              {t.stokBalances.emptyTitle}
            </p>
            <p className="text-xs text-muted-foreground">
              {t.stokBalances.emptyDesc}
            </p>
          </div>
        ) : (
          mobileSlice.map((item) => {
            const isExpanded = expandedRows.has(item.id_stok_balance);
            return (
              <div key={item.id_stok_balance} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleRow(item.id_stok_balance)}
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
                        • {item.batch_no || t.stokBalances.nonBatch}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2">
                    {renderAvailableBadge(item)}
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
                        {t.stokBalances.colExpireDate}
                      </span>
                      {renderExpiryBadge(item.expire_date)}
                    </div>
                    <div>
                      <span className="text-[11px] text-muted-foreground block">
                        {t.stokBalances.colReservedQty}
                      </span>
                      <span className="font-semibold text-foreground">
                        {item.reserved_qty}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* Mobile Pagination */}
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
