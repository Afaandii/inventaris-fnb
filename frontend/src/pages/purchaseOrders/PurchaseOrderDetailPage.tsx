import React, { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  Send,
  CheckCircle2,
  XCircle,
  Truck,
  Calendar,
  Boxes,
  PackageCheck,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { purchaseOrderService } from "@/services/purchaseOrderService";
import { userService } from "@/services/userService";
import {
  PurchaseOrderStatusModal,
  type TargetPOStatus,
} from "@/components/purchaseOrders/PurchaseOrderStatusModal";
import { PurchaseOrderDetailSkeleton } from "@/components/purchaseOrders/PurchaseOrderSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { PurchaseOrder, PurchaseStatus } from "@/types/purchaseOrder";
import type { User } from "@/types/user";

interface PurchaseOrderDetailPageProps {
  purchaseId?: number;
  onNavigate?: (path: string) => void;
}

export const PurchaseOrderDetailPage: React.FC<
  PurchaseOrderDetailPageProps
> = ({ purchaseId, onNavigate }) => {
  const { t, currentLanguage } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const effectiveId = purchaseId ?? (id ? Number(id) : undefined);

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

  const [po, setPo] = useState<PurchaseOrder | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [notFound, setNotFound] = useState(false);

  // Status modal
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState<TargetPOStatus | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusErrorMsg, setStatusErrorMsg] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!effectiveId) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setIsServerDown(false);
    setNotFound(false);

    try {
      const [poRes, userRes] = await Promise.all([
        purchaseOrderService.getById(effectiveId),
        userService.getAll(),
      ]);

      if (!poRes.isLive) {
        setIsServerDown(true);
        return;
      }
      if (poRes.notFound || !poRes.data) {
        setNotFound(true);
        return;
      }

      setPo(poRes.data);
      if (userRes.isLive) setUsers(userRes.data);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [effectiveId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadDetail();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDetail]);

  const formatDate = (isoString?: string) => {
    if (!isoString) return "—";
    try {
      const d = new Date(isoString);
      if (Number.isNaN(d.getTime()) || d.getFullYear() < 1900) return "—";
      return new Intl.DateTimeFormat(
        currentLanguage === "id" ? "id-ID" : "en-US",
        {
          dateStyle: "full",
          timeStyle: "medium",
        },
      ).format(d);
    } catch {
      return isoString;
    }
  };

  const formatCurrency = (val: string | number) => {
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
  };

  const getStatusBadge = (status: PurchaseStatus | string) => {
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
  };

  const handleConfirmStatusChange = async (approvedBy: number) => {
    if (!po || !targetStatus) return;
    setIsUpdatingStatus(true);
    setStatusErrorMsg(null);
    try {
      await purchaseOrderService.updateStatus(
        po.id_purchase,
        targetStatus,
        approvedBy,
      );
      setStatusModalOpen(false);
      setTargetStatus(null);
      setToastMessage(t.purchaseOrders.toastStatusSuccess);
      setTimeout(() => setToastMessage(null), 3500);
      await loadDetail();
    } catch (err) {
      setStatusErrorMsg(
        err instanceof Error ? err.message : t.purchaseOrders.toastError,
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (isLoading) {
    return <PurchaseOrderDetailSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadDetail} />;
  }

  if (notFound || !po) {
    return (
      <div className="max-w-5xl mx-auto space-y-4 py-8">
        <div className="p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium">
          {t.purchaseOrders.notFoundDesc}
        </div>
        <button
          type="button"
          onClick={() => handleNavigate("/purchasing/purchase-orders")}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          <span>{t.purchaseOrders.btnBack}</span>
        </button>
      </div>
    );
  }

  const st = po.status_purchase;
  const items = po.PurchaseItem ?? [];
  const canSubmit = st === "draft";
  const canApproveReject = st === "draft" || st === "pending";
  const canComplete = st === "approved" || st === "partially_received";
  const canCancel =
    st !== "completed" && st !== "rejected" && st !== "cancelled";
  const canCreateGR = st === "approved" || st === "partially_received";

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 animate-in fade-in duration-300">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border bg-emerald-600 text-white border-emerald-500 text-xs font-semibold animate-in slide-in-from-bottom-4 duration-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <button
          type="button"
          onClick={() => handleNavigate("/purchasing/purchase-orders")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.common.purchasing}
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => handleNavigate("/purchasing/purchase-orders")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.purchaseOrders.title}
        </button>
        <span>/</span>
        <span className="font-semibold text-foreground">
          {t.purchaseOrders.detailTitle}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold font-mono tracking-tight text-foreground">
              {po.po_number || po.purchase_code}
            </h1>
            {getStatusBadge(st)}
          </div>
          <p className="text-xs font-mono text-muted-foreground mt-1">
            {t.purchaseOrders.detailIdInfo
              .replace("{id}", String(po.id_purchase))
              .replace("{code}", po.purchase_code)
              .replace("{date}", formatDate(po.order_date))}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canSubmit && (
            <button
              type="button"
              onClick={() => {
                setStatusErrorMsg(null);
                setTargetStatus("pending");
                setStatusModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{t.purchaseOrders.btnSubmitPending}</span>
            </button>
          )}
          {canApproveReject && (
            <>
              <button
                type="button"
                onClick={() => {
                  setStatusErrorMsg(null);
                  setTargetStatus("approved");
                  setStatusModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-xs transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t.purchaseOrders.btnApprove}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStatusErrorMsg(null);
                  setTargetStatus("rejected");
                  setStatusModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20 text-xs font-semibold transition-all cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>{t.purchaseOrders.btnReject}</span>
              </button>
            </>
          )}
          {canCreateGR && (
            <button
              type="button"
              onClick={() =>
                handleNavigate(
                  `/purchasing/good-receipts/create?purchase_id=${po.id_purchase}`,
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              <PackageCheck className="w-3.5 h-3.5" />
              <span>{t.purchaseOrders.btnCreateGR}</span>
            </button>
          )}
          {canComplete && (
            <button
              type="button"
              onClick={() => {
                setStatusErrorMsg(null);
                setTargetStatus("completed");
                setStatusModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{t.purchaseOrders.btnComplete}</span>
            </button>
          )}
          {canCancel && (
            <button
              type="button"
              onClick={() => {
                setStatusErrorMsg(null);
                setTargetStatus("cancelled");
                setStatusModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20 text-xs font-semibold transition-all cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>{t.purchaseOrders.btnCancelPO}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleNavigate("/purchasing/purchase-orders")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
            <span>{t.purchaseOrders.btnBack}</span>
          </button>
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Supplier & Destination */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 border-b border-border/50 pb-2">
            <Truck className="w-4 h-4 text-primary" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t.purchaseOrders.sectionSupplierLocation}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.purchaseOrders.colSupplier}
              </span>
              <span className="font-semibold text-foreground">
                {po.Supplier?.supplier_name || `Supplier #${po.supplier_id}`}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.purchaseOrders.labelWarehouse}
              </span>
              <span className="font-semibold text-foreground">
                {po.Warehouse?.wirehouse_name ||
                  `Warehouse #${po.warehouse_id}`}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.purchaseOrders.labelOutlet}
              </span>
              <span className="font-medium text-foreground">
                {po.Oulet?.outlet_name || `Outlet #${po.outlet_id}`}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.purchaseOrders.colTotalAmount}
              </span>
              <span className="text-base font-bold text-primary">
                {formatCurrency(po.total_amount)}
              </span>
            </div>
          </div>

          <div className="text-xs pt-1">
            <span className="text-[11px] text-muted-foreground block mb-1">
              {t.purchaseOrders.labelNotes}
            </span>
            <p className="text-foreground/90 whitespace-pre-line">
              {po.notes || "—"}
            </p>
          </div>
        </div>

        {/* Card 2: Schedule & Approval */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 border-b border-border/50 pb-2">
            <Calendar className="w-4 h-4 text-primary" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t.purchaseOrders.sectionApprovalSchedule}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.purchaseOrders.labelCreatedBy}
              </span>
              <span className="font-semibold text-foreground">
                {po.CreatedByUsr?.name || `User #${po.created_by}`}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.purchaseOrders.labelApprovedBy}
              </span>
              <span className="font-semibold text-foreground">
                {po.ApprovedByUsr?.name ||
                  (po.approved_by > 0 ? `User #${po.approved_by}` : "—")}
              </span>
            </div>
          </div>

          <div className="space-y-2 text-xs pt-2 border-t border-border/40">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.purchaseOrders.labelExpectedAt}
              </span>
              <span className="font-medium text-foreground">
                {formatDate(po.expected_date)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.purchaseOrders.labelApprovedAt}
              </span>
              <span className="font-medium text-foreground">
                {formatDate(po.approved_at)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* PO Items Table */}
      <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex items-center gap-2 border-b border-border/50 pb-3">
          <Boxes className="w-4 h-4 text-primary" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {t.purchaseOrders.sectionItems} ({items.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border/60 text-muted-foreground">
                <th className="py-2.5 pr-4 font-semibold">#</th>
                <th className="py-2.5 pr-4 font-semibold">
                  {t.purchaseOrders.labelIngredient}
                </th>
                <th className="py-2.5 pr-4 font-semibold">
                  {t.purchaseOrders.labelQty}
                </th>
                <th className="py-2.5 pr-4 font-semibold">
                  {t.purchaseOrders.labelUnitPrice}
                </th>
                <th className="py-2.5 text-right font-semibold">
                  {t.purchaseOrders.labelSubtotal}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {items.map((item, idx) => (
                <tr key={item.id_purchase_item}>
                  <td className="py-2.5 pr-4 font-mono text-muted-foreground">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 pr-4 font-medium text-foreground">
                    {item.Ingredient?.ingre_name ||
                      `Ingredient #${item.ingredient_id}`}
                    {item.Ingredient?.ingre_code && (
                      <span className="block text-[11px] font-mono text-muted-foreground">
                        {item.Ingredient.ingre_code}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pr-4 font-mono font-semibold text-foreground">
                    {item.qty}{" "}
                    <span className="font-sans font-normal text-muted-foreground">
                      {item.Unit?.short_name ||
                        item.Unit?.unit_name ||
                        `Unit #${item.unit_id}`}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-foreground/85">
                    {formatCurrency(item.unit_price)}
                  </td>
                  <td className="py-2.5 text-right font-mono font-bold text-primary">
                    {formatCurrency(item.total_price)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border/70">
                <td
                  colSpan={4}
                  className="pt-3 pr-4 text-right font-semibold text-muted-foreground"
                >
                  {t.purchaseOrders.colTotalAmount}
                </td>
                <td className="pt-3 text-right text-base font-bold text-primary">
                  {formatCurrency(po.total_amount)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Status Modal */}
      <PurchaseOrderStatusModal
        isOpen={statusModalOpen}
        targetStatus={targetStatus}
        poLabel={`${po.po_number || po.purchase_code} — ${po.Supplier?.supplier_name || `Supplier #${po.supplier_id}`}`}
        users={users}
        isSubmitting={isUpdatingStatus}
        errorMsg={statusErrorMsg}
        onClose={() => {
          setStatusModalOpen(false);
          setTargetStatus(null);
          setStatusErrorMsg(null);
        }}
        onConfirm={handleConfirmStatusChange}
      />
    </div>
  );
};
