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
  Flame,
  BellRing,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  ChevronDown,
  Receipt,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type {
  OrderPaymentStatus,
  OrderStatus,
  SalesOrder,
} from "@/types/salesOrder";
import type { TargetSalesOrderStatus } from "./SalesOrderStatusModal";

// eslint-disable-next-line react-hooks/rules-of-hooks
DataTable.use(DT);

interface SalesOrderTableProps {
  salesOrders: SalesOrder[];
  onDetail: (order: SalesOrder) => void;
  onChangeStatus: (
    order: SalesOrder,
    targetStatus: TargetSalesOrderStatus,
  ) => void;
  onOpenFilter?: () => void;
  activeFilterCount?: number;
}

export const SalesOrderTable: React.FC<SalesOrderTableProps> = ({
  salesOrders,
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
  }, [salesOrders, searchQuery]);

  const formatCurrency = useCallback(
    (val: string | number) => {
      const num = typeof val === "string" ? parseFloat(val) : val;
      if (Number.isNaN(num)) return "—";
      return new Intl.NumberFormat(
        currentLanguage === "id" ? "id-ID" : "en-US",
        {
          style: "currency",
          currency: "IDR",
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        },
      ).format(num);
    },
    [currentLanguage],
  );

  const formatDate = useCallback(
    (dateStr?: string) => {
      if (!dateStr) return "—";
      try {
        return new Date(dateStr).toLocaleString(
          currentLanguage === "id" ? "id-ID" : "en-US",
          {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          },
        );
      } catch {
        return dateStr;
      }
    },
    [currentLanguage],
  );

  const getStatusBadge = useCallback(
    (status: OrderStatus) => {
      const map: Record<OrderStatus, { label: string; cls: string }> = {
        draft: {
          label: t.salesOrders.statusDraft,
          cls: "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20",
        },
        confirmed: {
          label: t.salesOrders.statusConfirmed,
          cls: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
        },
        processing: {
          label: t.salesOrders.statusProcessing,
          cls: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
        },
        ready: {
          label: t.salesOrders.statusReady,
          cls: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
        },
        completed: {
          label: t.salesOrders.statusCompleted,
          cls: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
        },
        cancelled: {
          label: t.salesOrders.statusCancelled,
          cls: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
        },
      };
      const item = map[status] ?? map.confirmed;
      return (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${item.cls}`}
        >
          {item.label}
        </span>
      );
    },
    [t],
  );

  const getPaymentBadge = useCallback(
    (status: OrderPaymentStatus) => {
      const map: Record<OrderPaymentStatus, { label: string; cls: string }> = {
        unpaid: {
          label: t.salesOrders.paymentUnpaid,
          cls: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
        },
        partial: {
          label: t.salesOrders.paymentPartial,
          cls: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
        },
        paid: {
          label: t.salesOrders.paymentPaid,
          cls: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
        },
        refunded: {
          label: t.salesOrders.paymentRefunded,
          cls: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
        },
        cancelled: {
          label: t.salesOrders.paymentCancelled,
          cls: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
        },
      };
      const item = map[status] ?? map.unpaid;
      return (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${item.cls}`}
        >
          {item.label}
        </span>
      );
    },
    [t],
  );

  const filteredMobile = useMemo(() => {
    if (!searchQuery.trim()) return salesOrders;
    const q = searchQuery.toLowerCase();
    return salesOrders.filter((order) => {
      return (
        order.order_number?.toLowerCase().includes(q) ||
        order.queue_number?.toLowerCase().includes(q) ||
        order.customer_name?.toLowerCase().includes(q) ||
        order.Outlet?.outlet_name?.toLowerCase().includes(q) ||
        order.Cashier?.name?.toLowerCase().includes(q) ||
        order.Table?.name?.toLowerCase().includes(q) ||
        order.status_order?.toLowerCase().includes(q)
      );
    });
  }, [salesOrders, searchQuery]);

  const totalMobilePages = Math.max(
    1,
    Math.ceil(filteredMobile.length / pageSize),
  );
  const paginatedMobile = useMemo(() => {
    const start = (mobilePage - 1) * pageSize;
    return filteredMobile.slice(start, start + pageSize);
  }, [filteredMobile, mobilePage, pageSize]);

  const tableData = useMemo(() => {
    return salesOrders.map((order) => [
      `${order.order_number} ${order.queue_number}`,
      `${order.customer_name || "Guest"} ${order.order_type} ${order.Table?.name || ""}`,
      `${order.Outlet?.outlet_name || ""} ${order.Cashier?.name || ""}`,
      order.order_date || order.created_at || "",
      String(order.total_amount ?? 0),
      order.payment_status,
      order.status_order,
      order.id_sales_order,
    ]);
  }, [salesOrders]);

  const columns = useMemo(
    () => [
      { title: t.salesOrders.colOrderQueue },
      { title: t.salesOrders.colCustomerType },
      { title: t.salesOrders.colOutletCashier },
      { title: t.salesOrders.colOrderDate },
      { title: t.salesOrders.colTotal },
      { title: t.salesOrders.colPaymentStatus },
      { title: t.salesOrders.colOrderStatus },
      { title: t.salesOrders.colActions, orderable: false, searchable: false },
    ],
    [t],
  );

  const renderQuickActions = (order: SalesOrder) => {
    const st = order.status_order;
    const isFinal = st === "completed" || st === "cancelled";

    return (
      <div className="flex items-center justify-end gap-1">
        <button
          type="button"
          onClick={() => onDetail(order)}
          title={t.salesOrders.actionDetail}
          className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
        >
          <Eye className="w-4 h-4" />
        </button>

        {!isFinal && (st === "draft" || st === "confirmed") && (
          <button
            type="button"
            onClick={() => onChangeStatus(order, "processing")}
            title={t.salesOrders.actionProcess}
            className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-500/10 transition-colors"
          >
            <Flame className="w-4 h-4" />
          </button>
        )}

        {!isFinal &&
          (st === "draft" || st === "confirmed" || st === "processing") && (
            <button
              type="button"
              onClick={() => onChangeStatus(order, "ready")}
              title={t.salesOrders.actionReady}
              className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-500/10 transition-colors"
            >
              <BellRing className="w-4 h-4" />
            </button>
          )}

        {!isFinal && (
          <button
            type="button"
            onClick={() => onChangeStatus(order, "completed")}
            title={t.salesOrders.actionComplete}
            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-500/10 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
          </button>
        )}

        {!isFinal && (
          <button
            type="button"
            onClick={() => onChangeStatus(order, "cancelled")}
            title={t.salesOrders.actionCancel}
            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-500/10 transition-colors"
          >
            <XCircle className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  };

  if (salesOrders.length === 0) {
    return (
      <div className="rounded-2xl border border-border/70 bg-card/80 p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
          <Receipt className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground">
          {t.salesOrders.emptyTitle}
        </h3>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
          {t.salesOrders.emptyDesc}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border/70 bg-card/80 backdrop-blur-sm shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 sm:p-5 border-b border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <select
            value={pageSize}
            onChange={handlePageSizeChange}
            className="px-2.5 py-1.5 rounded-xl border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder={t.salesOrders.searchPlaceholder}
              className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          {onOpenFilter && (
            <button
              type="button"
              onClick={onOpenFilter}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border border-border bg-background hover:bg-muted/60 transition-colors"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{t.salesOrders.btnFilter}</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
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
          data={tableData}
          columns={columns}
          options={{
            paging: true,
            pageLength: pageSize,
            searching: true,
            info: true,
            ordering: true,
            order: [[3, "desc"]],
            dom: "rtip",
          }}
          slots={{
            0: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const order = salesOrders.find((o) => o.id_sales_order === id);
              if (!order) return null;
              return (
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => onDetail(order)}
                    className="font-mono text-xs font-semibold text-primary hover:underline text-left"
                  >
                    {order.order_number}
                  </button>
                  <div className="text-[11px] text-muted-foreground font-mono">
                    {order.queue_number || "—"}
                  </div>
                </div>
              );
            },
            1: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const order = salesOrders.find((o) => o.id_sales_order === id);
              if (!order) return null;
              return (
                <div className="space-y-1">
                  <div className="text-xs font-medium text-foreground">
                    {order.customer_name || "Guest"}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                        order.order_type === "dine_in"
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {order.order_type === "dine_in"
                        ? t.salesOrders.typeDineIn
                        : t.salesOrders.typeTakeaway}
                    </span>
                    {order.order_type === "dine_in" && order.Table?.name && (
                      <span className="text-[11px] text-muted-foreground">
                        • {t.salesOrders.tableLabel} {order.Table.name}
                      </span>
                    )}
                  </div>
                </div>
              );
            },
            2: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const order = salesOrders.find((o) => o.id_sales_order === id);
              if (!order) return null;
              return (
                <div className="space-y-0.5">
                  <div className="text-xs font-medium text-foreground">
                    {order.Outlet?.outlet_name || `#${order.outlet_id}`}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {order.Cashier?.name || `User #${order.cashier_id}`}
                  </div>
                </div>
              );
            },
            3: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const order = salesOrders.find((o) => o.id_sales_order === id);
              if (!order) return null;
              return (
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {formatDate(order.order_date || order.created_at)}
                </span>
              );
            },
            4: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const order = salesOrders.find((o) => o.id_sales_order === id);
              if (!order) return null;
              const itemCount = order.SalesOrderItem?.length ?? 0;
              return (
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-foreground whitespace-nowrap">
                    {formatCurrency(order.total_amount)}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {itemCount} {t.salesOrders.itemCountSuffix}
                  </div>
                </div>
              );
            },
            5: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const order = salesOrders.find((o) => o.id_sales_order === id);
              if (!order) return null;
              return getPaymentBadge(order.payment_status);
            },
            6: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const order = salesOrders.find((o) => o.id_sales_order === id);
              if (!order) return null;
              return getStatusBadge(order.status_order);
            },
            7: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const order = salesOrders.find((o) => o.id_sales_order === id);
              if (!order) return null;
              return renderQuickActions(order);
            },
          }}
        />
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden divide-y divide-border/60">
        {paginatedMobile.map((order) => {
          const isExpanded = expandedRows.has(order.id_sales_order);
          return (
            <div key={order.id_sales_order} className="p-4 space-y-3">
              <div
                className="flex items-start justify-between gap-2 cursor-pointer"
                onClick={() => toggleRow(order.id_sales_order)}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary">
                      {order.order_number}
                    </span>
                    <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                      {order.queue_number}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-foreground">
                    {order.customer_name || "Guest"} •{" "}
                    {order.order_type === "dine_in"
                      ? `${t.salesOrders.typeDineIn}${order.Table?.name ? ` (${order.Table.name})` : ""}`
                      : t.salesOrders.typeTakeaway}
                  </div>
                  <div className="text-xs font-semibold text-foreground">
                    {formatCurrency(order.total_amount)}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  {getStatusBadge(order.status_order)}
                  {getPaymentBadge(order.payment_status)}
                  <ChevronDown
                    className={`w-4 h-4 text-muted-foreground transition-transform ${
                      isExpanded ? "rotate-180" : ""
                    }`}
                  />
                </div>
              </div>

              {isExpanded && (
                <div className="pt-2 border-t border-border/50 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {t.salesOrders.labelOutlet}:
                    </span>
                    <span className="font-medium">
                      {order.Outlet?.outlet_name || `#${order.outlet_id}`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {t.salesOrders.labelCashier}:
                    </span>
                    <span className="font-medium">
                      {order.Cashier?.name || `#${order.cashier_id}`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {t.salesOrders.colOrderDate}:
                    </span>
                    <span>{formatDate(order.order_date || order.created_at)}</span>
                  </div>
                  <div className="pt-2 flex justify-end">
                    {renderQuickActions(order)}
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
              className="px-3 py-1.5 rounded-lg border border-border disabled:opacity-40"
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
              className="px-3 py-1.5 rounded-lg border border-border disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
