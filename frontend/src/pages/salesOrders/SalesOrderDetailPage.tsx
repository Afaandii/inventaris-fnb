import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ChevronRight,
  ArrowLeft,
  Flame,
  BellRing,
  CheckCircle2,
  XCircle,
  CreditCard,
  Receipt,
  User as UserIcon,
  Store,
  UtensilsCrossed,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { salesOrderService } from "@/services/salesOrderService";
import { userService } from "@/services/userService";
import { SalesOrderDetailSkeleton } from "@/components/salesOrders/SalesOrderSkeleton";
import {
  SalesOrderStatusModal,
  type TargetSalesOrderStatus,
} from "@/components/salesOrders/SalesOrderStatusModal";
import { Server502 } from "@/components/common/Server502";
import type {
  OrderPaymentStatus,
  OrderStatus,
  SalesOrder,
} from "@/types/salesOrder";
import type { User } from "@/types/user";

interface SalesOrderDetailPageProps {
  onNavigate?: (path: string) => void;
}

export const SalesOrderDetailPage: React.FC<SalesOrderDetailPageProps> = ({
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

  const [order, setOrder] = useState<SalesOrder | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [targetStatus, setTargetStatus] =
    useState<TargetSalesOrderStatus | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusErrorMsg, setStatusErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    const orderId = Number(id);
    if (!orderId || Number.isNaN(orderId)) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setIsServerDown(false);
    setNotFound(false);

    try {
      const [orderRes, usersRes] = await Promise.all([
        salesOrderService.getById(orderId),
        userService.getAll(),
      ]);

      if (!orderRes.isLive) {
        setIsServerDown(true);
      } else if (orderRes.notFound || !orderRes.data) {
        setNotFound(true);
      } else {
        setOrder(orderRes.data);
      }
      setUsers(usersRes.data);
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

  const getStatusBadge = (status: OrderStatus) => {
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
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${item.cls}`}
      >
        {item.label}
      </span>
    );
  };

  const getPaymentBadge = (status: OrderPaymentStatus) => {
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
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${item.cls}`}
      >
        {item.label}
      </span>
    );
  };

  const openStatusModal = (nextStatus: TargetSalesOrderStatus) => {
    setTargetStatus(nextStatus);
    setStatusErrorMsg(null);
    setStatusModalOpen(true);
  };

  const handleConfirmStatus = async (userId: number) => {
    if (!order || !targetStatus) return;
    setIsUpdatingStatus(true);
    setStatusErrorMsg(null);
    try {
      if (targetStatus === "cancelled") {
        await salesOrderService.cancelOrder(order.id_sales_order, userId);
        setToastMsg(t.salesOrders.toastCancelSuccess);
      } else {
        await salesOrderService.updateStatus(
          order.id_sales_order,
          targetStatus,
          userId,
        );
        setToastMsg(t.salesOrders.toastStatusSuccess);
      }
      setStatusModalOpen(false);
      setTimeout(() => setToastMsg(null), 3500);
      await loadDetail();
    } catch (err) {
      setStatusErrorMsg(
        err instanceof Error ? err.message : t.salesOrders.toastError,
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (isLoading) {
    return <SalesOrderDetailSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadDetail} />;
  }

  if (notFound || !order) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto text-muted-foreground">
          <Receipt className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-foreground">
          {t.salesOrders.notFoundTitle}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t.salesOrders.notFoundDesc}
        </p>
        <button
          type="button"
          onClick={() => handleNavigate("/sales/sales-orders")}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.salesOrders.btnBack}</span>
        </button>
      </div>
    );
  }

  const isFinal =
    order.status_order === "completed" || order.status_order === "cancelled";

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border bg-emerald-600 text-white border-emerald-500 text-xs sm:text-sm font-medium">
          {toastMsg}
        </div>
      )}

      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span>{t.salesOrders.breadcrumbModule}</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <button
          type="button"
          onClick={() => handleNavigate("/sales/sales-orders")}
          className="hover:text-foreground transition-colors"
        >
          {t.salesOrders.title}
        </button>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-foreground font-medium font-mono">
          {order.order_number}
        </span>
      </nav>

      {/* Header & Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold font-mono text-foreground">
              {order.order_number}
            </h1>
            {getStatusBadge(order.status_order)}
            {getPaymentBadge(order.payment_status)}
          </div>
          <p className="text-xs text-muted-foreground">
            {t.salesOrders.detailIdInfo
              .replace("{id}", String(order.id_sales_order))
              .replace("{queue}", order.queue_number || "—")
              .replace(
                "{date}",
                formatDate(order.order_date || order.created_at),
              )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleNavigate("/sales/sales-orders")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card hover:bg-muted/60 text-xs font-medium transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.salesOrders.btnBack}</span>
          </button>

          {order.payment_status !== "paid" &&
            order.status_order !== "cancelled" && (
              <button
                type="button"
                onClick={() =>
                  handleNavigate(
                    `/sales/payments/create?sales_order_id=${order.id_sales_order}`,
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold transition-colors shadow-sm"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>{t.salesOrders.btnGoPayment}</span>
              </button>
            )}

          {!isFinal &&
            (order.status_order === "draft" ||
              order.status_order === "confirmed") && (
              <button
                type="button"
                onClick={() => openStatusModal("processing")}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>{t.salesOrders.actionProcess}</span>
              </button>
            )}

          {!isFinal &&
            (order.status_order === "draft" ||
              order.status_order === "confirmed" ||
              order.status_order === "processing") && (
              <button
                type="button"
                onClick={() => openStatusModal("ready")}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>{t.salesOrders.actionReady}</span>
              </button>
            )}

          {!isFinal && (
            <button
              type="button"
              onClick={() => openStatusModal("completed")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{t.salesOrders.actionComplete}</span>
            </button>
          )}

          {!isFinal && (
            <button
              type="button"
              onClick={() => openStatusModal("cancelled")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>{t.salesOrders.actionCancel}</span>
            </button>
          )}
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Customer, Table & Staff */}
        <div className="rounded-2xl border border-border/70 bg-card/80 p-5 space-y-3.5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground border-b border-border/60 pb-2.5 flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-primary" />
            <span>{t.salesOrders.sectionCustomerTable}</span>
          </h2>
          <div className="space-y-2 text-xs sm:text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrders.labelCustomerName}:
              </span>
              <span className="font-medium text-foreground">
                {order.customer_name || "Guest"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrders.labelOrderType}:
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-foreground">
                <UtensilsCrossed className="w-3.5 h-3.5 text-primary" />
                {order.order_type === "dine_in"
                  ? `${t.salesOrders.typeDineIn}${
                      order.Table?.name ? ` (${order.Table.name})` : ""
                    }`
                  : t.salesOrders.typeTakeaway}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrders.labelOutlet}:
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-foreground">
                <Store className="w-3.5 h-3.5 text-muted-foreground" />
                {order.Outlet?.outlet_name || `#${order.outlet_id}`}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrders.labelCashier}:
              </span>
              <span className="font-medium text-foreground">
                {order.Cashier?.name || `User #${order.cashier_id}`}
              </span>
            </div>
            {order.notes && (
              <div className="pt-2 border-t border-border/50">
                <span className="text-muted-foreground block mb-1">
                  {t.salesOrders.labelOrderNotes}:
                </span>
                <p className="text-xs text-foreground bg-muted/40 p-2.5 rounded-xl">
                  {order.notes}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Billing Summary */}
        <div className="rounded-2xl border border-border/70 bg-card/80 p-5 space-y-3.5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground border-b border-border/60 pb-2.5 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-primary" />
            <span>{t.salesOrders.labelPaymentSummary}</span>
          </h2>
          <div className="space-y-2 text-xs sm:text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrders.labelSubtotal}:
              </span>
              <span className="font-mono">
                {formatCurrency(order.subtotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrders.labelDiscount}:
              </span>
              <span className="font-mono text-rose-600 dark:text-rose-400">
                -{formatCurrency(order.discount_amount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrders.labelTax}:
              </span>
              <span className="font-mono">
                {formatCurrency(order.tax_amount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrders.labelService}:
              </span>
              <span className="font-mono">
                {formatCurrency(order.service_charge)}
              </span>
            </div>
            <div className="flex justify-between pt-2.5 border-t border-border/60 text-sm sm:text-base font-bold">
              <span>{t.salesOrders.labelGrandTotalOfficial}:</span>
              <span className="font-mono text-primary">
                {formatCurrency(order.total_amount)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Order Items Table */}
      <div className="rounded-2xl border border-border/70 bg-card/80 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-border/60">
          <h2 className="text-sm font-semibold text-foreground">
            {t.salesOrders.sectionOrderItemsDetail}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-muted/40 text-muted-foreground border-b border-border/60">
              <tr>
                <th className="px-4 py-3 font-medium">
                  {t.salesOrders.labelVariant}
                </th>
                <th className="px-4 py-3 font-medium text-right">
                  {t.salesOrders.labelUnitPrice}
                </th>
                <th className="px-4 py-3 font-medium text-right">
                  {t.salesOrders.labelQty}
                </th>
                <th className="px-4 py-3 font-medium text-right">
                  {t.salesOrders.labelItemDiscount}
                </th>
                <th className="px-4 py-3 font-medium text-right">
                  {t.salesOrders.labelSubtotal}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {(order.SalesOrderItem ?? []).map((item) => (
                <tr key={item.id_sales_order_item}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-foreground">
                      {item.ProductVariant?.Product?.prod_name || "Product"} —{" "}
                      {item.ProductVariant?.variant_name ||
                        `Variant #${item.product_variant_id}`}
                    </div>
                    {item.notes && (
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        {item.notes}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    {formatCurrency(item.unit_price)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">{item.qty}</td>
                  <td className="px-4 py-3 text-right font-mono text-rose-600 dark:text-rose-400">
                    {formatCurrency(item.discount_amount)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold">
                    {formatCurrency(item.total_amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment History */}
      <div className="rounded-2xl border border-border/70 bg-card/80 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-border/60">
          <h2 className="text-sm font-semibold text-foreground">
            {t.salesOrders.sectionPaymentsHistory}
          </h2>
        </div>
        {!order.Payment || order.Payment.length === 0 ? (
          <div className="p-6 text-center text-xs sm:text-sm text-muted-foreground">
            {t.salesOrders.noPaymentsYet}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-muted/40 text-muted-foreground border-b border-border/60">
                <tr>
                  <th className="px-4 py-3 font-medium">
                    {t.salesOrders.paymentCode}
                  </th>
                  <th className="px-4 py-3 font-medium">
                    {t.salesOrders.paymentMethod}
                  </th>
                  <th className="px-4 py-3 font-medium text-right">
                    {t.salesOrders.paymentAmount}
                  </th>
                  <th className="px-4 py-3 font-medium">
                    {t.salesOrders.colPaymentStatus}
                  </th>
                  <th className="px-4 py-3 font-medium">
                    {t.salesOrders.paymentDate}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {order.Payment.map((pay) => (
                  <tr key={pay.id_payment}>
                    <td className="px-4 py-3 font-mono font-medium">
                      {pay.payment_code}
                    </td>
                    <td className="px-4 py-3 uppercase text-xs">
                      {pay.payment_method}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold">
                      {formatCurrency(pay.paid_amount)}
                    </td>
                    <td className="px-4 py-3">{pay.payment_status}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDate(pay.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Status Modal */}
      <SalesOrderStatusModal
        isOpen={statusModalOpen}
        targetStatus={targetStatus}
        orderLabel={order.order_number}
        users={users}
        isSubmitting={isUpdatingStatus}
        errorMsg={statusErrorMsg}
        onClose={() => {
          if (!isUpdatingStatus) setStatusModalOpen(false);
        }}
        onConfirm={handleConfirmStatus}
      />
    </div>
  );
};
