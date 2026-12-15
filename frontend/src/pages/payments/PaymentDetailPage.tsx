import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ChevronRight,
  ArrowLeft,
  CreditCard,
  Receipt,
  ExternalLink,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { paymentService } from "@/services/paymentService";
import { PaymentDetailSkeleton } from "@/components/payments/PaymentSkeleton";
import { Server502 } from "@/components/common/Server502";
import type {
  Payment,
  PaymentMethod,
  PaymentStatus,
} from "@/types/payment";

interface PaymentDetailPageProps {
  onNavigate?: (path: string) => void;
}

export const PaymentDetailPage: React.FC<PaymentDetailPageProps> = ({
  onNavigate,
}) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t, currentLanguage } = useTranslation();

  const handleNavigate = useCallback(
    (path: string) => {
      if (onNavigate) {
        onNavigate(path);
      } else {
        navigate(path);
      }
    },
    [onNavigate, navigate],
  );

  const [payment, setPayment] = useState<Payment | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const loadDetail = useCallback(async () => {
    const paymentId = Number(id);
    if (!paymentId || Number.isNaN(paymentId)) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setIsServerDown(false);
    setNotFound(false);

    try {
      const res = await paymentService.getById(paymentId);
      if (!res.isLive) {
        setIsServerDown(true);
      } else if (res.notFound || !res.data) {
        setNotFound(true);
      } else {
        setPayment(res.data);
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadDetail();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDetail]);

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

  const getMethodLabel = (method: PaymentMethod) => {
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
  };

  const getStatusBadge = (status: PaymentStatus) => {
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
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${item.cls}`}
      >
        {item.label}
      </span>
    );
  };

  if (isLoading) {
    return <PaymentDetailSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadDetail} />;
  }

  if (notFound || !payment) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto text-muted-foreground">
          <CreditCard className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-foreground">
          {t.payments.notFoundTitle}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t.payments.notFoundDesc}
        </p>
        <button
          type="button"
          onClick={() => handleNavigate("/sales/payments")}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.payments.btnBack}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span>{t.payments.breadcrumbModule}</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <button
          type="button"
          onClick={() => handleNavigate("/sales/payments")}
          className="hover:text-foreground transition-colors"
        >
          {t.payments.title}
        </button>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-foreground font-medium font-mono">
          {payment.payment_code}
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold font-mono text-foreground">
              {payment.payment_code}
            </h1>
            {getStatusBadge(payment.payment_status)}
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
              {getMethodLabel(payment.payment_method)}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {t.payments.detailIdInfo
              .replace("{id}", String(payment.id_payment))
              .replace("{date}", formatDate(payment.created_at))}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleNavigate("/sales/payments")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card hover:bg-muted/60 text-xs font-medium transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.payments.btnBack}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              handleNavigate(
                `/sales/sales-orders/detail/${payment.sales_order_id}`,
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold transition-colors shadow-sm"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{t.payments.btnViewSalesOrder}</span>
          </button>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Payment Transaction Info */}
        <div className="rounded-2xl border border-border/70 bg-card/80 p-5 space-y-3.5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground border-b border-border/60 pb-2.5 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-primary" />
            <span>{t.payments.sectionPaymentInfo}</span>
          </h2>
          <div className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.payments.labelPaymentMethod}:
              </span>
              <span className="font-medium text-foreground">
                {getMethodLabel(payment.payment_method)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.payments.labelPaymentProvider}:
              </span>
              <span className="font-medium uppercase text-foreground">
                {payment.payment_provider || "manual"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.payments.colPaidAmount}:
              </span>
              <span className="font-mono font-bold text-primary">
                {formatCurrency(payment.paid_amount)}
              </span>
            </div>
            {payment.payment_method === "cash" && (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {t.payments.labelCashReceived}:
                  </span>
                  <span className="font-mono">
                    {formatCurrency(payment.cash_received)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {t.payments.labelChangeAmount}:
                  </span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                    {formatCurrency(payment.change_amount)}
                  </span>
                </div>
              </>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.payments.colReference}:
              </span>
              <span className="font-mono">
                {payment.reference_number || "—"}
              </span>
            </div>
            {payment.payment_reference && (
              <div className="pt-2 border-t border-border/50">
                <span className="text-muted-foreground block mb-1">
                  {t.payments.labelPaymentReference}:
                </span>
                <p className="text-xs text-foreground bg-muted/40 p-2.5 rounded-xl font-mono">
                  {payment.payment_reference}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Linked Sales Order */}
        <div className="rounded-2xl border border-border/70 bg-card/80 p-5 space-y-3.5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground border-b border-border/60 pb-2.5 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-primary" />
            <span>{t.payments.sectionOrderRefInfo}</span>
          </h2>
          <div className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.payments.labelOrderNumber}:
              </span>
              <button
                type="button"
                onClick={() =>
                  handleNavigate(
                    `/sales/sales-orders/detail/${payment.sales_order_id}`,
                  )
                }
                className="font-mono font-semibold text-primary hover:underline"
              >
                {payment.SalesOrder?.order_number ||
                  `Order #${payment.sales_order_id}`}
              </button>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.payments.labelCustomerName}:
              </span>
              <span className="font-medium text-foreground">
                {payment.SalesOrder?.customer_name || "Guest"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.payments.labelOrderType}:
              </span>
              <span className="font-medium uppercase text-foreground">
                {payment.SalesOrder?.order_type || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.payments.labelOrderTotal}:
              </span>
              <span className="font-mono font-semibold text-foreground">
                {payment.SalesOrder
                  ? formatCurrency(payment.SalesOrder.total_amount)
                  : "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.payments.labelOrderStatus}:
              </span>
              <span className="font-medium uppercase text-foreground">
                {payment.SalesOrder?.status_order || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.payments.labelOrderPaymentStatus}:
              </span>
              <span className="font-medium uppercase text-foreground">
                {payment.SalesOrder?.payment_status || "—"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
