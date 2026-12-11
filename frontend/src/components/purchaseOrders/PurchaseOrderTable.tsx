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
  Send,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  ChevronDown,
  Truck,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { PurchaseOrder, PurchaseStatus } from "@/types/purchaseOrder";
import type { TargetPOStatus } from "./PurchaseOrderStatusModal";

// eslint-disable-next-line react-hooks/rules-of-hooks
DataTable.use(DT);

interface PurchaseOrderTableProps {
  purchaseOrders: PurchaseOrder[];
  onDetail: (po: PurchaseOrder) => void;
  onChangeStatus: (po: PurchaseOrder, targetStatus: TargetPOStatus) => void;
  onOpenFilter?: () => void;
  activeFilterCount?: number;
}

export const PurchaseOrderTable: React.FC<PurchaseOrderTableProps> = ({
  purchaseOrders,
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
  }, [purchaseOrders, searchQuery]);

  const formatCurrency = useCallback(
    (val: string | number) => {
      const num = typeof val === "string" ? parseFloat(val) : val;
      if (Number.isNaN(num)) return "—";
      return new Intl.NumberFormat(
        currentLanguage === "id" ? "id-ID" : "en-US",
        {
          style: "currency",
          currency: "IDR",
          maximumFractionDigits: 0,
        },
      ).format(num);
    },
    [currentLanguage],
  );

  const formatDate = useCallback(
    (isoString?: string) => {
      if (!isoString) return "—";
      try {
        const d = new Date(isoString);
        if (Number.isNaN(d.getTime()) || d.getFullYear() < 1900) return "—";
        return new Intl.DateTimeFormat(
          currentLanguage === "id" ? "id-ID" : "en-US",
          {
            dateStyle: "medium",
          },
        ).format(d);
      } catch {
        return isoString;
      }
    },
    [currentLanguage],
  );

  const getStatusBadge = useCallback(
    (status: PurchaseStatus | string) => {
      switch (status) {
        case "draft":
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-muted text-muted-foreground border border-border">
              {t.purchaseOrders.statusDraft}
            </span>
          );
        case "pending":
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              {t.purchaseOrders.statusPending}
            </span>
          );
        case "approved":
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              {t.purchaseOrders.statusApproved}
            </span>
          );
        case "partially_received":
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
              {t.purchaseOrders.statusPartiallyReceived}
            </span>
          );
        case "completed":
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              {t.purchaseOrders.statusCompleted}
            </span>
          );
        case "rejected":
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-destructive/10 text-destructive border border-destructive/20">
              {t.purchaseOrders.statusRejected}
            </span>
          );
        case "cancelled":
          return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-destructive/10 text-destructive border border-destructive/20">
              {t.purchaseOrders.statusCancelled}
            </span>
          );
        default:
          return status;
      }
    },
    [t],
  );

  const mobileFilteredData = useMemo(() => {
    if (!searchQuery.trim()) return purchaseOrders;
    const q = searchQuery.toLowerCase().trim();
    return purchaseOrders.filter(
      (po) =>
        (po.po_number || "").toLowerCase().includes(q) ||
        (po.purchase_code || "").toLowerCase().includes(q) ||
        (po.Supplier?.supplier_name || "").toLowerCase().includes(q) ||
        (po.Warehouse?.wirehouse_name || "").toLowerCase().includes(q) ||
        (po.Oulet?.outlet_name || "").toLowerCase().includes(q) ||
        (po.notes || "").toLowerCase().includes(q),
    );
  }, [purchaseOrders, searchQuery]);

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
        title: t.purchaseOrders.colPONumber,
        data: "po_number",
        className: "dt-left",
      },
      {
        title: t.purchaseOrders.colSupplier,
        data: "supplier_id",
        className: "dt-left",
      },
      {
        title: t.purchaseOrders.colWarehouseOutlet,
        data: "warehouse_id",
        className: "dt-left",
      },
      {
        title: t.purchaseOrders.colOrderDate,
        data: "order_date",
        className: "dt-left",
      },
      {
        title: t.purchaseOrders.colTotalAmount,
        data: "total_amount",
        className: "dt-left",
      },
      {
        title: t.purchaseOrders.colStatus,
        data: "status_purchase",
        className: "dt-left",
      },
      {
        title: t.purchaseOrders.colAction,
        data: null,
        orderable: false,
        searchable: false,
        width: "145px",
        className: "dt-right",
      },
    ];
  }, [t]);

  const slots = useMemo(() => {
    return {
      0: (_data: unknown, row: PurchaseOrder) => (
        <div className="min-w-[140px]">
          <div className="font-mono font-semibold text-xs text-foreground">
            {row.po_number || row.purchase_code}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {row.PurchaseItem?.length ?? 0} {t.purchaseOrders.itemsCountLabel}
          </div>
        </div>
      ),

      1: (_data: unknown, row: PurchaseOrder) => (
        <span className="text-xs font-medium text-foreground truncate max-w-[170px] inline-block">
          {row.Supplier?.supplier_name || `Supplier #${row.supplier_id}`}
        </span>
      ),

      2: (_data: unknown, row: PurchaseOrder) => (
        <div className="min-w-[150px] text-xs">
          <div className="font-medium text-foreground truncate max-w-[170px]">
            {row.Warehouse?.wirehouse_name || `Warehouse #${row.warehouse_id}`}
          </div>
          <div className="text-[11px] text-muted-foreground truncate max-w-[170px]">
            {row.Oulet?.outlet_name || `Outlet #${row.outlet_id}`}
          </div>
        </div>
      ),

      3: (_data: unknown, row: PurchaseOrder) => (
        <div className="text-xs">
          <div className="text-foreground/90">{formatDate(row.order_date)}</div>
          {formatDate(row.expected_date) !== "—" && (
            <div className="text-[11px] text-muted-foreground">
              ETA: {formatDate(row.expected_date)}
            </div>
          )}
        </div>
      ),

      4: (_data: unknown, row: PurchaseOrder) => (
        <span className="text-xs font-bold text-primary">
          {formatCurrency(row.total_amount)}
        </span>
      ),

      5: (_data: unknown, row: PurchaseOrder) =>
        getStatusBadge(row.status_purchase),

      6: (_data: unknown, row: PurchaseOrder) => {
        const st = row.status_purchase;
        const canSubmit = st === "draft";
        const canApprove = st === "draft" || st === "pending";
        const canCancel =
          st !== "completed" && st !== "rejected" && st !== "cancelled";

        return (
          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => onDetail(row)}
              title={t.purchaseOrders.detailTitle}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4" />
            </button>
            {canSubmit && (
              <button
                type="button"
                onClick={() => onChangeStatus(row, "pending")}
                title={t.purchaseOrders.btnSubmitPending}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
            {canApprove && (
              <button
                type="button"
                onClick={() => onChangeStatus(row, "approved")}
                title={t.purchaseOrders.btnApprove}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-blue-600 hover:bg-blue-500/10 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
              </button>
            )}
            {canCancel && (
              <button
                type="button"
                onClick={() => onChangeStatus(row, "cancelled")}
                title={t.purchaseOrders.btnCancelPO}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      },
    };
  }, [t, formatCurrency, formatDate, getStatusBadge, onDetail, onChangeStatus]);

  return (
    <div className="rounded-2xl border border-border/70 bg-card/90 backdrop-blur-xs shadow-xs overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 sm:p-5 border-b border-border/60 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{t.purchaseOrders.showEntries}</span>
          <select
            value={pageSize}
            onChange={handlePageSizeChange}
            className="h-9 px-2.5 rounded-xl border border-border/80 bg-background text-xs font-medium text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <span>{t.purchaseOrders.entries}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder={t.purchaseOrders.searchPlaceholder}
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
      {purchaseOrders.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground">
            <Truck className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            {t.purchaseOrders.emptyTitle}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {t.purchaseOrders.emptyDesc}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop DataTable */}
          <div className="hidden md:block p-4 overflow-x-auto">
            <DataTable
              ref={dtRef}
              data={purchaseOrders}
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
                  info: `${t.purchaseOrders.showing} _START_ ${t.purchaseOrders.to} _END_ ${t.purchaseOrders.of} _TOTAL_ ${t.purchaseOrders.entries}`,
                  infoEmpty: "",
                  zeroRecords: t.purchaseOrders.emptyTitle,
                },
              }}
              className="display w-full text-left border-collapse"
            />
          </div>

          {/* Mobile Accordion Cards */}
          <div className="md:hidden divide-y divide-border/60">
            {paginatedMobileData.map((item) => {
              const isExpanded = expandedRows.has(item.id_purchase);
              return (
                <div key={item.id_purchase} className="p-4 space-y-3">
                  <div
                    onClick={() => toggleRow(item.id_purchase)}
                    className="flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                        <Truck className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-mono font-semibold text-foreground truncate">
                          {item.po_number || item.purchase_code}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          {item.Supplier?.supplier_name ||
                            `Supplier #${item.supplier_id}`}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {getStatusBadge(item.status_purchase)}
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
                          {t.purchaseOrders.colTotalAmount}:
                        </span>
                        <span className="font-bold text-primary">
                          {formatCurrency(item.total_amount)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t.purchaseOrders.colWarehouseOutlet}:
                        </span>
                        <span className="font-medium text-foreground">
                          {item.Warehouse?.wirehouse_name ||
                            `Warehouse #${item.warehouse_id}`}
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
                        {(item.status_purchase === "draft" ||
                          item.status_purchase === "pending") && (
                          <button
                            type="button"
                            onClick={() => onChangeStatus(item, "approved")}
                            className="px-3 py-1.5 rounded-lg border border-blue-500/30 bg-blue-500/10 text-xs font-medium text-blue-600 dark:text-blue-400 cursor-pointer"
                          >
                            {t.purchaseOrders.btnApprove}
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
