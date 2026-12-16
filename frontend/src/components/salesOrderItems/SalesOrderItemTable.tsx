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
  Search,
  Filter,
  ChevronDown,
  ShoppingBag,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { OrderStatus } from "@/types/salesOrder";
import type { SalesOrderItemWithOrder } from "@/types/salesOrderItem";

// eslint-disable-next-line react-hooks/rules-of-hooks
DataTable.use(DT);

interface SalesOrderItemTableProps {
  items: SalesOrderItemWithOrder[];
  onDetail: (item: SalesOrderItemWithOrder) => void;
  onDetailOrder: (salesOrderId: number) => void;
  onOpenFilter?: () => void;
  activeFilterCount?: number;
}

export const SalesOrderItemTable: React.FC<SalesOrderItemTableProps> = ({
  items,
  onDetail,
  onDetailOrder,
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
  }, [items, searchQuery]);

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

  const getOrderStatusBadge = useCallback(
    (status?: OrderStatus) => {
      if (!status) return null;
      const map: Record<OrderStatus, { label: string; cls: string }> = {
        draft: {
          label: t.salesOrders.statusDraft,
          cls: "bg-slate-500/10 text-slate-600 dark:text-slate-400",
        },
        confirmed: {
          label: t.salesOrders.statusConfirmed,
          cls: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
        },
        processing: {
          label: t.salesOrders.statusProcessing,
          cls: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
        },
        ready: {
          label: t.salesOrders.statusReady,
          cls: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
        },
        completed: {
          label: t.salesOrders.statusCompleted,
          cls: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        },
        cancelled: {
          label: t.salesOrders.statusCancelled,
          cls: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
        },
      };
      const item = map[status];
      return (
        <span
          className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold ${item.cls}`}
        >
          {item.label}
        </span>
      );
    },
    [t],
  );

  const filteredMobile = useMemo(() => {
    if (!searchQuery.trim()) return items;
    const q = searchQuery.toLowerCase();
    return items.filter((item) => {
      return (
        item.SalesOrder?.order_number?.toLowerCase().includes(q) ||
        item.SalesOrder?.customer_name?.toLowerCase().includes(q) ||
        item.ProductVariant?.Product?.prod_name?.toLowerCase().includes(q) ||
        item.ProductVariant?.variant_name?.toLowerCase().includes(q) ||
        item.ProductVariant?.variant_code?.toLowerCase().includes(q) ||
        item.notes?.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery]);

  const totalMobilePages = Math.max(
    1,
    Math.ceil(filteredMobile.length / pageSize),
  );
  const paginatedMobile = useMemo(() => {
    const start = (mobilePage - 1) * pageSize;
    return filteredMobile.slice(start, start + pageSize);
  }, [filteredMobile, mobilePage, pageSize]);

  const tableData = useMemo(() => {
    return items.map((item) => [
      `${item.SalesOrder?.order_number || `#${item.sales_order_id}`} ${item.SalesOrder?.customer_name || ""}`,
      `${item.ProductVariant?.Product?.prod_name || ""} ${item.ProductVariant?.variant_name || ""} ${item.ProductVariant?.variant_code || ""} ${item.notes || ""}`,
      item.qty,
      String(item.unit_price ?? 0),
      String(item.discount_amount ?? 0),
      String(item.total_amount ?? 0),
      item.created_at || "",
      item.id_sales_order_item,
    ]);
  }, [items]);

  const columns = useMemo(
    () => [
      { title: t.salesOrderItems.colOrderRef },
      { title: t.salesOrderItems.colProductVariant },
      { title: t.salesOrderItems.colQty },
      { title: t.salesOrderItems.colUnitPrice },
      { title: t.salesOrderItems.colDiscount },
      { title: t.salesOrderItems.colSubtotal },
      { title: t.salesOrderItems.colCreatedAt },
      {
        title: t.salesOrderItems.colActions,
        orderable: false,
        searchable: false,
      },
    ],
    [t],
  );

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-border/70 bg-card/80 p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
          <ShoppingBag className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground">
          {t.salesOrderItems.emptyTitle}
        </h3>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
          {t.salesOrderItems.emptyDesc}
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
              placeholder={t.salesOrderItems.searchPlaceholder}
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
              <span>{t.salesOrderItems.btnFilter}</span>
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
            order: [[6, "desc"]],
            dom: "rtip",
          }}
          slots={{
            0: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const item = items.find((i) => i.id_sales_order_item === id);
              if (!item) return null;
              return (
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onDetailOrder(item.sales_order_id)}
                      className="font-mono text-xs font-semibold text-primary hover:underline text-left"
                    >
                      {item.SalesOrder?.order_number ||
                        `Order #${item.sales_order_id}`}
                    </button>
                    {getOrderStatusBadge(item.SalesOrder?.status_order)}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {item.SalesOrder?.customer_name || "Guest"}
                  </div>
                </div>
              );
            },
            1: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const item = items.find((i) => i.id_sales_order_item === id);
              if (!item) return null;
              return (
                <div className="space-y-0.5">
                  <div className="text-xs font-medium text-foreground">
                    {item.ProductVariant?.Product?.prod_name || "Product"} —{" "}
                    {item.ProductVariant?.variant_name ||
                      `Variant #${item.product_variant_id}`}
                  </div>
                  <div className="text-[11px] text-muted-foreground font-mono">
                    {item.ProductVariant?.variant_code || "—"}
                    {item.notes ? ` • ${item.notes}` : ""}
                  </div>
                </div>
              );
            },
            2: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const item = items.find((i) => i.id_sales_order_item === id);
              if (!item) return null;
              return (
                <span className="font-mono text-xs font-semibold text-foreground">
                  {item.qty}
                </span>
              );
            },
            3: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const item = items.find((i) => i.id_sales_order_item === id);
              if (!item) return null;
              return (
                <span className="font-mono text-xs text-foreground whitespace-nowrap">
                  {formatCurrency(item.unit_price)}
                </span>
              );
            },
            4: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const item = items.find((i) => i.id_sales_order_item === id);
              if (!item) return null;
              return (
                <span className="font-mono text-xs text-rose-600 dark:text-rose-400 whitespace-nowrap">
                  {formatCurrency(item.discount_amount)}
                </span>
              );
            },
            5: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const item = items.find((i) => i.id_sales_order_item === id);
              if (!item) return null;
              return (
                <span className="font-mono text-xs font-semibold text-foreground whitespace-nowrap">
                  {formatCurrency(item.total_amount)}
                </span>
              );
            },
            6: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const item = items.find((i) => i.id_sales_order_item === id);
              if (!item) return null;
              return (
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {formatDate(item.created_at)}
                </span>
              );
            },
            7: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const item = items.find((i) => i.id_sales_order_item === id);
              if (!item) return null;
              return (
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => onDetail(item)}
                    title={t.salesOrderItems.actionDetail}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              );
            },
          }}
        />
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden divide-y divide-border/60">
        {paginatedMobile.map((item) => {
          const isExpanded = expandedRows.has(item.id_sales_order_item);
          return (
            <div key={item.id_sales_order_item} className="p-4 space-y-3">
              <div
                className="flex items-start justify-between gap-2 cursor-pointer"
                onClick={() => toggleRow(item.id_sales_order_item)}
              >
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-foreground">
                    {item.ProductVariant?.Product?.prod_name || "Product"} —{" "}
                    {item.ProductVariant?.variant_name ||
                      `Variant #${item.product_variant_id}`}
                  </div>
                  <div className="font-mono text-[11px] text-primary">
                    {item.SalesOrder?.order_number ||
                      `Order #${item.sales_order_id}`}{" "}
                    • Qty: {item.qty}
                  </div>
                  <div className="text-xs font-semibold font-mono text-foreground">
                    {formatCurrency(item.total_amount)}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  {getOrderStatusBadge(item.SalesOrder?.status_order)}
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
                      {t.salesOrderItems.colUnitPrice}:
                    </span>
                    <span className="font-mono">
                      {formatCurrency(item.unit_price)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {t.salesOrderItems.colDiscount}:
                    </span>
                    <span className="font-mono">
                      {formatCurrency(item.discount_amount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {t.salesOrderItems.colCreatedAt}:
                    </span>
                    <span>{formatDate(item.created_at)}</span>
                  </div>
                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onDetail(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{t.salesOrderItems.actionDetail}</span>
                    </button>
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
