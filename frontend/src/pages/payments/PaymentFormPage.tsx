import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ChevronRight,
  ArrowLeft,
  Save,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Receipt,
  CreditCard,
  Banknote,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { paymentService } from "@/services/paymentService";
import { salesOrderService } from "@/services/salesOrderService";
import { PaymentFormSkeleton } from "@/components/payments/PaymentSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { SalesOrder } from "@/types/salesOrder";
import type {
  Payment,
  PaymentMethod,
  PaymentProvider,
  PaymentStatus,
} from "@/types/payment";

interface PaymentFormPageProps {
  onNavigate?: (path: string) => void;
}

export const PaymentFormPage: React.FC<PaymentFormPageProps> = ({
  onNavigate,
}) => {
  const { t, currentLanguage } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialOrderIdParam = Number(searchParams.get("sales_order_id") || 0);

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

  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [existingPayments, setExistingPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form states
  const [selectedOrderId, setSelectedOrderId] = useState<number>(
    initialOrderIdParam > 0 ? initialOrderIdParam : 0,
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [paymentProvider, setPaymentProvider] =
    useState<PaymentProvider>("manual");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("paid");
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [paymentReference, setPaymentReference] = useState<string>("");

  const paidByOrderMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const p of existingPayments) {
      if (p.payment_status === "paid") {
        const prev = map.get(p.sales_order_id) ?? 0;
        map.set(p.sales_order_id, prev + (Number(p.paid_amount) || 0));
      }
    }
    return map;
  }, [existingPayments]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);
    try {
      const [ordersRes, paymentsRes] = await Promise.all([
        salesOrderService.getAll(),
        paymentService.getAll(),
      ]);

      if (!ordersRes.isLive && !paymentsRes.isLive) {
        setIsServerDown(true);
        return;
      }

      setOrders(ordersRes.data);
      setExistingPayments(paymentsRes.data);

      // Compute paid map locally to pre-fill remaining balance on initial load
      const localPaidMap = new Map<number, number>();
      for (const p of paymentsRes.data) {
        if (p.payment_status === "paid") {
          localPaidMap.set(
            p.sales_order_id,
            (localPaidMap.get(p.sales_order_id) ?? 0) +
              (Number(p.paid_amount) || 0),
          );
        }
      }

      let targetOrder: SalesOrder | undefined;
      if (initialOrderIdParam > 0) {
        targetOrder = ordersRes.data.find(
          (o) => o.id_sales_order === initialOrderIdParam,
        );
      } else {
        targetOrder = ordersRes.data.find(
          (o) =>
            o.status_order !== "cancelled" && o.payment_status !== "paid",
        );
      }

      if (targetOrder) {
        setSelectedOrderId(targetOrder.id_sales_order);
        const alreadyPaid = localPaidMap.get(targetOrder.id_sales_order) ?? 0;
        const remaining = Math.max(
          0,
          (Number(targetOrder.total_amount) || 0) - alreadyPaid,
        );
        setPaidAmount(remaining);
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [initialOrderIdParam]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const selectedOrder = useMemo(() => {
    return orders.find((o) => o.id_sales_order === selectedOrderId) ?? null;
  }, [orders, selectedOrderId]);

  const orderTotal = Number(selectedOrder?.total_amount) || 0;
  const orderAlreadyPaid = selectedOrder
    ? paidByOrderMap.get(selectedOrder.id_sales_order) ?? 0
    : 0;
  const orderRemaining = Math.max(0, orderTotal - orderAlreadyPaid);

  const isOrderCancelled = selectedOrder?.status_order === "cancelled";

  const changeAmount = useMemo(() => {
    if (paymentMethod !== "cash") return 0;
    if (!cashReceived || cashReceived <= 0) return 0;
    return Math.max(0, cashReceived - (paidAmount || 0));
  }, [paymentMethod, cashReceived, paidAmount]);

  const formatCurrency = useCallback(
    (val: number) => {
      return new Intl.NumberFormat(
        currentLanguage === "id" ? "id-ID" : "en-US",
        {
          style: "currency",
          currency: "IDR",
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        },
      ).format(val);
    },
    [currentLanguage],
  );

  const handleOrderChange = (newId: number) => {
    setSelectedOrderId(newId);
    const found = orders.find((o) => o.id_sales_order === newId);
    if (found) {
      const alreadyPaid = paidByOrderMap.get(found.id_sales_order) ?? 0;
      const remaining = Math.max(
        0,
        (Number(found.total_amount) || 0) - alreadyPaid,
      );
      setPaidAmount(remaining);
      setCashReceived(0);
    } else {
      setPaidAmount(0);
      setCashReceived(0);
    }
  };

  const handleMethodChange = (method: PaymentMethod) => {
    setPaymentMethod(method);
    if (method !== "cash") {
      setCashReceived(0);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedOrderId || selectedOrderId <= 0) {
      setErrorMsg(t.payments.valOrderRequired);
      return;
    }
    if (isOrderCancelled) {
      setErrorMsg(t.payments.valOrderCancelled);
      return;
    }
    if (!paidAmount || paidAmount <= 0) {
      setErrorMsg(t.payments.valPaidAmountRequired);
      return;
    }
    if (
      paymentMethod === "cash" &&
      cashReceived > 0 &&
      cashReceived < paidAmount
    ) {
      setErrorMsg(t.payments.valCashInsufficient);
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await paymentService.create({
        sales_order_id: selectedOrderId,
        payment_method: paymentMethod,
        paid_amount: Number(paidAmount),
        cash_received:
          paymentMethod === "cash" ? Number(cashReceived) || 0 : undefined,
        payment_provider: paymentProvider,
        payment_status: paymentStatus,
        reference_number: referenceNumber.trim(),
        payment_reference: paymentReference.trim(),
      });

      if (created?.id_payment) {
        handleNavigate(`/sales/payments/detail/${created.id_payment}`);
      } else {
        handleNavigate("/sales/payments");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.payments.toastError);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <PaymentFormSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadData} />;
  }

  const methodOptions: { value: PaymentMethod; label: string }[] = [
    { value: "cash", label: t.payments.methodCash },
    { value: "qris", label: t.payments.methodQris },
    { value: "bank_transfer", label: t.payments.methodBankTransfer },
    { value: "debit_card", label: t.payments.methodDebitCard },
    { value: "credit_card", label: t.payments.methodCreditCard },
    { value: "e_wallet", label: t.payments.methodEWallet },
    { value: "card", label: t.payments.methodCard },
  ];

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
        <span className="text-foreground font-medium">
          {t.payments.btnCreate}
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {t.payments.createTitle}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            {t.payments.createSubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleNavigate("/sales/payments")}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-muted/60 text-xs font-medium transition-colors self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.payments.btnBack}</span>
        </button>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-xs sm:text-sm text-destructive">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Select Sales Order */}
        <div className="rounded-2xl border border-border/70 bg-card/80 p-5 sm:p-6 space-y-4 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground border-b border-border/60 pb-3 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-primary" />
            <span>{t.payments.sectionSelectOrder}</span>
          </h2>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">
              {t.payments.labelSalesOrder}{" "}
              <span className="text-destructive">*</span>
            </label>
            <select
              value={selectedOrderId}
              onChange={(e) => handleOrderChange(Number(e.target.value))}
              required
              className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value={0}>{t.payments.placeholderSalesOrder}</option>
              {orders.map((o) => {
                const paid = paidByOrderMap.get(o.id_sales_order) ?? 0;
                const rem = Math.max(0, (Number(o.total_amount) || 0) - paid);
                const disabled = o.status_order === "cancelled";
                return (
                  <option
                    key={o.id_sales_order}
                    value={o.id_sales_order}
                    disabled={disabled}
                  >
                    {o.order_number} — {o.customer_name || "Guest"} (
                    {formatCurrency(Number(o.total_amount) || 0)}) [
                    {o.status_order === "cancelled"
                      ? t.payments.statusCancelled
                      : o.payment_status === "paid"
                        ? t.payments.statusPaid
                        : `${t.payments.orderSummaryRemaining}: ${formatCurrency(rem)}`}
                    ]
                  </option>
                );
              })}
            </select>
          </div>

          {selectedOrder && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-muted/40 border border-border/60">
                <div>
                  <div className="text-[11px] text-muted-foreground">
                    {t.payments.orderSummaryTotal}
                  </div>
                  <div className="text-sm font-bold font-mono text-foreground mt-0.5">
                    {formatCurrency(orderTotal)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">
                    {t.payments.orderSummaryAlreadyPaid}
                  </div>
                  <div className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {formatCurrency(orderAlreadyPaid)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">
                    {t.payments.orderSummaryRemaining}
                  </div>
                  <div className="text-sm font-bold font-mono text-primary mt-0.5">
                    {formatCurrency(orderRemaining)}
                  </div>
                </div>
              </div>

              {isOrderCancelled && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-700 dark:text-rose-300">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{t.payments.orderCancelledWarning}</span>
                </div>
              )}

              {!isOrderCancelled && selectedOrder.payment_status === "paid" && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{t.payments.orderAlreadyPaidInfo}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Payment Details */}
        <div className="rounded-2xl border border-border/70 bg-card/80 p-5 sm:p-6 space-y-5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground border-b border-border/60 pb-3 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-primary" />
            <span>{t.payments.sectionPaymentDetail}</span>
          </h2>

          {/* Payment Method Pills */}
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-2">
              {t.payments.labelPaymentMethod}{" "}
              <span className="text-destructive">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {methodOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleMethodChange(opt.value)}
                  className={`px-3 py-2 rounded-xl border text-xs font-medium transition-colors text-center ${
                    paymentMethod === opt.value
                      ? "border-primary bg-primary/10 text-primary font-semibold"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Paid Amount */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  {t.payments.labelPaidAmount}{" "}
                  <span className="text-destructive">*</span>
                </label>
                {selectedOrder && orderRemaining > 0 && (
                  <button
                    type="button"
                    onClick={() => setPaidAmount(orderRemaining)}
                    className="text-[11px] font-semibold text-primary hover:underline"
                  >
                    {t.payments.btnPayFullRemaining}
                  </button>
                )}
              </div>
              <input
                type="number"
                min={1}
                step="any"
                value={paidAmount}
                onChange={(e) =>
                  setPaidAmount(Math.max(0, Number(e.target.value) || 0))
                }
                required
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            {/* Cash Received (Only for cash) */}
            {paymentMethod === "cash" && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Banknote className="w-3.5 h-3.5" />
                    {t.payments.labelCashReceived}
                  </label>
                  <button
                    type="button"
                    onClick={() => setCashReceived(paidAmount)}
                    className="text-[11px] font-semibold text-primary hover:underline"
                  >
                    {t.payments.btnExactCash}
                  </button>
                </div>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={cashReceived}
                  onChange={(e) =>
                    setCashReceived(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  {t.payments.cashReceivedHint}
                </p>
              </div>
            )}

            {/* Provider */}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                {t.payments.labelPaymentProvider}
              </label>
              <select
                value={paymentProvider}
                onChange={(e) =>
                  setPaymentProvider(e.target.value as PaymentProvider)
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="manual">{t.payments.providerManual}</option>
                <option value="midtrans">{t.payments.providerMidtrans}</option>
                <option value="xendit">{t.payments.providerXendit}</option>
                <option value="tripay">{t.payments.providerTripay}</option>
                <option value="doku">{t.payments.providerDoku}</option>
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                {t.payments.labelPaymentStatus}
              </label>
              <select
                value={paymentStatus}
                onChange={(e) =>
                  setPaymentStatus(e.target.value as PaymentStatus)
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="paid">{t.payments.statusPaid}</option>
                <option value="pending">{t.payments.statusPending}</option>
                <option value="failed">{t.payments.statusFailed}</option>
                <option value="cancelled">{t.payments.statusCancelled}</option>
                <option value="refunded">{t.payments.statusRefunded}</option>
              </select>
            </div>

            {/* Reference Number */}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                {t.payments.labelReferenceNumber}
              </label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder={t.payments.placeholderReferenceNumber}
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            {/* Payment Reference */}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                {t.payments.labelPaymentReference}
              </label>
              <input
                type="text"
                value={paymentReference}
                onChange={(e) => setPaymentReference(e.target.value)}
                placeholder={t.payments.placeholderPaymentReference}
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>

          {paymentMethod === "cash" && (
            <div className="p-4 rounded-xl bg-muted/40 border border-border/60 flex items-center justify-between">
              <span className="text-xs sm:text-sm font-medium text-muted-foreground">
                {t.payments.labelChangeAmount}
              </span>
              <span className="text-base sm:text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {formatCurrency(changeAmount)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleNavigate("/sales/payments")}
              disabled={isSubmitting}
              className="px-4 py-2.5 text-xs sm:text-sm font-medium rounded-xl border border-border hover:bg-muted/60 transition-colors"
            >
              {t.payments.btnCancel}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isOrderCancelled}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>
                {isSubmitting
                  ? t.payments.btnSaving
                  : t.payments.btnSubmitCreate}
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
