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
  CreditCard,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type {
  Payment,
  PaymentMethod,
  PaymentStatus,
} from "@/types/payment";

// eslint-disable-next-line react-hooks/rules-of-hooks
DataTable.use(DT);

interface PaymentTableProps {
  payments: Payment[];
  onDetail: (payment: Payment) => void;
  onDetailOrder?: (salesOrderId: number) => void;
  onOpenFilter?: () => void;
  activeFilterCount?: number;
}

export const PaymentTable: React.FC<PaymentTableProps> = ({
  payments,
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
  }, [payments, searchQuery]);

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

  const getMethodLabel = useCallback(
    (method: PaymentMethod) => {
      const map: Record<PaymentMethod, string> = {
        cash: t.payments.methodCash,
        card: t.payments.methodCard,
        qris: t.payments.methodQris,
        bank_transfer: t.payments.methodBankTransfer,
        debit_card: t.payments.methodDebitCard,
        credit_card: t.payments.methodCreditCard,
        e_wallet: t.payments.methodEWallet,
      };
      return map[method] ?? method;
    },
    [t],
  );

  const getStatusBadge = useCallback(
    (status: PaymentStatus) => {
      const map: Record<PaymentStatus, { label: string; cls: string }> = {
        pending: {
          label: t.payments.statusPending,
          cls: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
        },
        paid: {
          label: t.payments.statusPaid,
          cls: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
        },
        failed: {
          label: t.payments.statusFailed,
          cls: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
        },
        cancelled: {
          label: t.payments.statusCancelled,
          cls: "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20",
        },
        refunded: {
          label: t.payments.statusRefunded,
          cls: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
        },
      };
      const item = map[status] ?? map.paid;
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

  const filteredMobile = useMemo(() => {
    if (!searchQuery.trim()) return payments;
    const q = searchQuery.toLowerCase();
    return payments.filter((p) => {
      return (
        p.payment_code?.toLowerCase().includes(q) ||
        p.SalesOrder?.order_number?.toLowerCase().includes(q) ||
        p.SalesOrder?.customer_name?.toLowerCase().includes(q) ||
        p.reference_number?.toLowerCase().includes(q) ||
        p.payment_reference?.toLowerCase().includes(q) ||
        p.payment_method?.toLowerCase().includes(q) ||
        p.payment_provider?.toLowerCase().includes(q)
      );
    });
  }, [payments, searchQuery]);

  const totalMobilePages = Math.max(
    1,
    Math.ceil(filteredMobile.length / pageSize),
  );
  const paginatedMobile = useMemo(() => {
    const start = (mobilePage - 1) * pageSize;
    return filteredMobile.slice(start, start + pageSize);
  }, [filteredMobile, mobilePage, pageSize]);

  const tableData = useMemo(() => {
    return payments.map((p) => [
      p.payment_code,
      `${p.SalesOrder?.order_number || `#${p.sales_order_id}`} ${p.SalesOrder?.customer_name || ""}`,
      `${p.payment_method} ${p.payment_provider}`,
      String(p.paid_amount ?? 0),
      `${p.reference_number || ""} ${p.payment_reference || ""}`,
      p.created_at || "",
      p.payment_status,
      p.id_payment,
    ]);
  }, [payments]);

  const columns = useMemo(
    () => [
      { title: t.payments.colPaymentCode },
      { title: t.payments.colSalesOrder },
      { title: t.payments.colMethodProvider },
      { title: t.payments.colPaidAmount },
      { title: t.payments.colReference },
      { title: t.payments.colCreatedAt },
      { title: t.payments.colStatus },
      { title: t.payments.colActions, orderable: false, searchable: false },
    ],
    [t],
  );

  if (payments.length === 0) {
    return (
      <div className="rounded-2xl border border-border/70 bg-card/80 p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
          <CreditCard className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground">
          {t.payments.emptyTitle}
        </h3>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
          {t.payments.emptyDesc}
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
              placeholder={t.payments.searchPlaceholder}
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
              <span>{t.payments.btnFilter}</span>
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
            order: [[5, "desc"]],
            dom: "rtip",
          }}
          slots={{
            0: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const payment = payments.find((p) => p.id_payment === id);
              if (!payment) return null;
              return (
                <button
                  type="button"
                  onClick={() => onDetail(payment)}
                  className="font-mono text-xs font-semibold text-primary hover:underline text-left"
                >
                  {payment.payment_code}
                </button>
              );
            },
            1: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const payment = payments.find((p) => p.id_payment === id);
              if (!payment) return null;
              return (
                <div className="space-y-0.5">
                  {onDetailOrder ? (
                    <button
                      type="button"
                      onClick={() => onDetailOrder(payment.sales_order_id)}
                      className="font-mono text-xs font-medium text-foreground hover:text-primary hover:underline text-left"
                    >
                      {payment.SalesOrder?.order_number ||
                        `Order #${payment.sales_order_id}`}
                    </button>
                  ) : (
                    <div className="font-mono text-xs font-medium text-foreground">
                      {payment.SalesOrder?.order_number ||
                        `Order #${payment.sales_order_id}`}
                    </div>
                  )}
                  <div className="text-[11px] text-muted-foreground">
                    {payment.SalesOrder?.customer_name || "Guest"}
                  </div>
                </div>
              );
            },
            2: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const payment = payments.find((p) => p.id_payment === id);
              if (!payment) return null;
              return (
                <div className="space-y-0.5">
                  <div className="text-xs font-medium text-foreground">
                    {getMethodLabel(payment.payment_method)}
                  </div>
                  <div className="text-[11px] text-muted-foreground uppercase">
                    {payment.payment_provider || "manual"}
                  </div>
                </div>
              );
            },
            3: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const payment = payments.find((p) => p.id_payment === id);
              if (!payment) return null;
              const changeNum = Number(payment.change_amount) || 0;
              return (
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-foreground whitespace-nowrap font-mono">
                    {formatCurrency(payment.paid_amount)}
                  </div>
                  {payment.payment_method === "cash" && changeNum > 0 && (
                    <div className="text-[11px] text-muted-foreground font-mono">
                      {t.payments.changeLabel}: {formatCurrency(changeNum)}
                    </div>
                  )}
                </div>
              );
            },
            4: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const payment = payments.find((p) => p.id_payment === id);
              if (!payment) return null;
              return (
                <div className="space-y-0.5 text-xs text-muted-foreground">
                  <div className="font-mono">
                    {payment.reference_number || "—"}
                  </div>
                  {payment.payment_reference && (
                    <div className="text-[11px] truncate max-w-[160px]">
                      {payment.payment_reference}
                    </div>
                  )}
                </div>
              );
            },
            5: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const payment = payments.find((p) => p.id_payment === id);
              if (!payment) return null;
              return (
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {formatDate(payment.created_at)}
                </span>
              );
            },
            6: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const payment = payments.find((p) => p.id_payment === id);
              if (!payment) return null;
              return getStatusBadge(payment.payment_status);
            },
            7: (_data: unknown, row: unknown[]) => {
              const id = Number(row[7]);
              const payment = payments.find((p) => p.id_payment === id);
              if (!payment) return null;
              return (
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => onDetail(payment)}
                    title={t.payments.actionDetail}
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
        {paginatedMobile.map((payment) => {
          const isExpanded = expandedRows.has(payment.id_payment);
          return (
            <div key={payment.id_payment} className="p-4 space-y-3">
              <div
                className="flex items-start justify-between gap-2 cursor-pointer"
                onClick={() => toggleRow(payment.id_payment)}
              >
                <div className="space-y-1">
                  <div className="font-mono text-xs font-bold text-primary">
                    {payment.payment_code}
                  </div>
                  <div className="text-xs font-medium text-foreground">
                    {payment.SalesOrder?.order_number ||
                      `Order #${payment.sales_order_id}`}{" "}
                    • {getMethodLabel(payment.payment_method)}
                  </div>
                  <div className="text-xs font-semibold text-foreground font-mono">
                    {formatCurrency(payment.paid_amount)}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  {getStatusBadge(payment.payment_status)}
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
                      {t.payments.labelPaymentProvider}:
                    </span>
                    <span className="font-medium uppercase">
                      {payment.payment_provider || "manual"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {t.payments.colReference}:
                    </span>
                    <span className="font-mono">
                      {payment.reference_number || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {t.payments.colCreatedAt}:
                    </span>
                    <span>{formatDate(payment.created_at)}</span>
                  </div>
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => onDetail(payment)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{t.payments.actionDetail}</span>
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
