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
import {
  Eye,
  Play,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  ChevronDown,
  ChefHat,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { Production, ProductionStatus } from "@/types/production";
import type { TargetProductionStatus } from "./ProductionStatusModal";

// eslint-disable-next-line react-hooks/rules-of-hooks
DataTable.use(DT);

interface ProductionTableProps {
  productions: Production[];
  onDetail: (production: Production) => void;
  onChangeStatus: (
    production: Production,
    targetStatus: TargetProductionStatus,
  ) => void;
  onOpenFilter?: () => void;
  activeFilterCount?: number;
}

export const ProductionTable: React.FC<ProductionTableProps> = ({
  productions,
  onDetail,
  onChangeStatus,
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
  }, [productions, searchQuery]);

  const formatDate = useCallback(
    (isoString?: string) => {
      if (!isoString) return "—";
      try {
        return new Intl.DateTimeFormat(
          currentLanguage === "id" ? "id-ID" : "en-US",
          {
            dateStyle: "medium",
            timeStyle: "short",
          },
        ).format(new Date(isoString));
      } catch {
        return isoString;
      }
    },
    [currentLanguage],
  );

  const getStatusBadge = useCallback(
    (status: ProductionStatus | string) => {
      switch (status) {
        case "draft":
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-muted text-muted-foreground border border-border">
              {t.productions.statusDraft}
            </span>
          );
        case "in_progress":
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              {t.productions.statusInProgress}
            </span>
          );
        case "completed":
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              {t.productions.statusCompleted}
            </span>
          );
        case "cancelled":
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-destructive/10 text-destructive border border-destructive/20">
              {t.productions.statusCancelled}
            </span>
          );
        default:
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-muted text-muted-foreground">
              {status}
            </span>
          );
      }
    },
    [t],
  );

  const mobileFilteredData = useMemo(() => {
    if (!searchQuery.trim()) return productions;
    const q = searchQuery.toLowerCase().trim();
    return productions.filter(
      (p) =>
        String(p.id_production).includes(q) ||
        (p.Product?.prod_name || "").toLowerCase().includes(q) ||
        (p.Outlet?.outlet_name || "").toLowerCase().includes(q) ||
        (p.Warehouse?.wirehouse_name || "").toLowerCase().includes(q) ||
        (p.CreatedByUsr?.name || "").toLowerCase().includes(q) ||
        (p.notes || "").toLowerCase().includes(q),
    );
  }, [productions, searchQuery]);

  const totalMobilePages = Math.max(
    1,
    Math.ceil(mobileFilteredData.length / pageSize),
  );
  const paginatedMobileData = useMemo(() => {
    const start = (mobilePage - 1) * pageSize;
    return mobileFilteredData.slice(start, start + pageSize);
  }, [mobileFilteredData, mobilePage, pageSize]);

  const columns = useMemo(() => {
    return [
      {
        title: "#",
        data: "id_production",
        width: "60px",
        className: "dt-center",
      },
      {
        title: t.productions.colBatch,
        data: "product_id",
        className: "dt-left",
      },
      {
        title: t.productions.colLocation,
        data: "warehouse_id",
        className: "dt-left",
      },
      {
        title: t.productions.colQty,
        data: "qty",
        className: "dt-left",
      },
      {
        title: t.productions.colDate,
        data: "production_date",
        className: "dt-left",
      },
      {
        title: t.productions.colCreator,
        data: "created_by",
        className: "dt-left",
      },
      {
        title: t.productions.colStatus,
        data: "status_production",
        className: "dt-left",
      },
      {
        title: t.productions.colAction,
        data: null,
        orderable: false,
        searchable: false,
        width: "130px",
        className: "dt-right",
      },
    ];
  }, [t]);

  const slots = useMemo(() => {
    return {
      0: (_data: unknown, row: Production) => (
        <span className="font-mono text-xs font-semibold text-muted-foreground">
          #{row.id_production}
        </span>
      ),

      1: (_data: unknown, row: Production) => (
        <div className="min-w-[170px]">
          <div className="font-semibold text-xs text-foreground truncate max-w-[200px]">
            {row.Product?.prod_name || `Product #${row.product_id}`}
          </div>
          <div className="text-[11px] font-mono text-muted-foreground truncate">
            {row.Product?.prod_code || "—"}
            {row.Product?.Category?.category_name
              ? ` • ${row.Product.Category.category_name}`
              : ""}
          </div>
        </div>
      ),

      2: (_data: unknown, row: Production) => (
        <div className="min-w-[150px] text-xs">
          <div className="font-medium text-foreground truncate max-w-[170px]">
            {row.Outlet?.outlet_name || `Outlet #${row.outlet_id}`}
          </div>
          <div className="text-[11px] text-muted-foreground truncate max-w-[170px]">
            {row.Warehouse?.wirehouse_name || `Warehouse #${row.warehouse_id}`}
          </div>
        </div>
      ),

      3: (_data: unknown, row: Production) => (
        <span className="text-xs font-mono font-bold text-primary">
          {row.qty}{" "}
          <span className="font-sans font-medium text-foreground/80">
            {row.Unit?.short_name || row.Unit?.unit_name || ""}
          </span>
        </span>
      ),

      4: (_data: unknown, row: Production) => (
        <span className="text-xs text-foreground/80">
          {formatDate(row.production_date)}
        </span>
      ),

      5: (_data: unknown, row: Production) => (
        <span className="text-xs text-foreground/80 truncate max-w-[130px] inline-block">
          {row.CreatedByUsr?.name || `User #${row.created_by}`}
        </span>
      ),

      6: (_data: unknown, row: Production) =>
        getStatusBadge(row.status_production),

      7: (_data: unknown, row: Production) => {
        const st = row.status_production;
        return (
          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => onDetail(row)}
              title={t.productions.detailTitle}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4" />
            </button>
            {st === "draft" && (
              <button
                type="button"
                onClick={() => onChangeStatus(row, "in_progress")}
                title={t.productions.btnStartProgress}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-blue-600 hover:bg-blue-500/10 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4" />
              </button>
            )}
            {(st === "draft" || st === "in_progress") && (
              <>
                <button
                  type="button"
                  onClick={() => onChangeStatus(row, "completed")}
                  title={t.productions.btnCompleteProduction}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-emerald-600 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onChangeStatus(row, "cancelled")}
                  title={t.productions.btnCancelProduction}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        );
      },
    };
  }, [t, formatDate, getStatusBadge, onDetail, onChangeStatus]);

  return (
    <div className="rounded-2xl border border-border/70 bg-card/90 backdrop-blur-xs shadow-xs overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 sm:p-5 border-b border-border/60 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{t.productions.showEntries}</span>
          <select
            value={pageSize}
            onChange={handlePageSizeChange}
            className="h-9 px-2.5 rounded-xl border border-border/80 bg-background text-xs font-medium text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <span>{t.productions.entries}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder={t.productions.searchPlaceholder}
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-border/80 bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
            />
          </div>

          {onOpenFilter && (
            <button
              type="button"
              onClick={onOpenFilter}
              className={`relative inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                activeFilterCount > 0
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border/80 bg-background text-foreground hover:bg-muted"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{t.common.filter}</span>
              {activeFilterCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                  {activeFilterCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {productions.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground">
            <ChefHat className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            {t.productions.emptyTitle}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {t.productions.emptyDesc}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop DataTable */}
          <div className="hidden md:block p-4 overflow-x-auto">
            <DataTable
              ref={dtRef}
              data={productions}
              columns={columns}
              slots={slots}
              options={{
                paging: true,
                pageLength: pageSize,
                searching: true,
                ordering: true,
                info: true,
                dom: "tip",
                language: {
                  info: `${t.productions.showing} _START_ ${t.productions.to} _END_ ${t.productions.of} _TOTAL_ ${t.productions.entries}`,
                  infoEmpty: "",
                  zeroRecords: t.productions.emptyTitle,
                },
              }}
              className="display w-full text-left border-collapse"
            />
          </div>

          {/* Mobile Accordion Cards */}
          <div className="md:hidden divide-y divide-border/60">
            {paginatedMobileData.map((item) => {
              const isExpanded = expandedRows.has(item.id_production);
              return (
                <div key={item.id_production} className="p-4 space-y-3">
                  <div
                    onClick={() => toggleRow(item.id_production)}
                    className="flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0 font-mono text-xs font-bold">
                        #{item.id_production}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">
                          {item.Product?.prod_name ||
                            `Product #${item.product_id}`}
                        </div>
                        <div className="text-[11px] font-mono text-muted-foreground truncate">
                          {item.qty} {item.Unit?.short_name || ""} •{" "}
                          {item.Warehouse?.wirehouse_name ||
                            `Warehouse #${item.warehouse_id}`}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {getStatusBadge(item.status_production)}
                      <ChevronDown
                        className={`w-4 h-4 text-muted-foreground transition-transform ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-2 border-t border-border/40 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t.productions.colDate}:
                        </span>
                        <span className="font-medium text-foreground">
                          {formatDate(item.production_date)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t.productions.colCreator}:
                        </span>
                        <span className="font-medium text-foreground">
                          {item.CreatedByUsr?.name ||
                            `User #${item.created_by}`}
                        </span>
                      </div>

                      <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onDetail(item)}
                          className="px-3 py-1.5 rounded-lg border border-border/70 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                        >
                          Detail
                        </button>
                        {item.status_production === "draft" && (
                          <button
                            type="button"
                            onClick={() => onChangeStatus(item, "in_progress")}
                            className="px-3 py-1.5 rounded-lg border border-blue-500/30 bg-blue-500/10 text-xs font-medium text-blue-600 dark:text-blue-400 cursor-pointer"
                          >
                            {t.productions.btnStartProgress}
                          </button>
                        )}
                        {(item.status_production === "draft" ||
                          item.status_production === "in_progress") && (
                          <button
                            type="button"
                            onClick={() => onChangeStatus(item, "completed")}
                            className="px-3 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs font-medium text-emerald-600 dark:text-emerald-400 cursor-pointer"
                          >
                            {t.productions.btnCompleteProduction}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {totalMobilePages > 1 && (
              <div className="p-3 flex items-center justify-between text-xs text-muted-foreground">
                <button
                  type="button"
                  disabled={mobilePage <= 1}
                  onClick={() => setMobilePage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-border/70 disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <span>
                  {mobilePage} / {totalMobilePages}
                </span>
                <button
                  type="button"
                  disabled={mobilePage >= totalMobilePages}
                  onClick={() =>
                    setMobilePage((p) => Math.min(totalMobilePages, p + 1))
                  }
                  className="px-3 py-1.5 rounded-lg border border-border/70 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
