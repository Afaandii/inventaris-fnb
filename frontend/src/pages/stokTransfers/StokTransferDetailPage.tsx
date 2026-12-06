import React, { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  Warehouse,
  UserCheck,
  Boxes,
  CheckCircle2,
  PackageCheck,
  Ban,
  AlertCircle,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { stokTransferService } from "@/services/stokTransferService";
import { userService } from "@/services/userService";
import { StokTransferDetailSkeleton } from "@/components/stokTransfers/StokTransferSkeleton";
import {
  StokTransferStatusModal,
  type TargetTransferStatus,
} from "@/components/stokTransfers/StokTransferStatusModal";
import { Server502 } from "@/components/common/Server502";
import type { StokTransfer } from "@/types/stokTransfer";
import type { User } from "@/types/user";
import {
  formatMovementDateTime,
  parseDecimal,
} from "@/utils/stokMovementHelpers";
import {
  getTransferStatusBadgeClass,
  getTransferStatusLabel,
  isValidYearDate,
} from "@/utils/stokTransferHelpers";

interface StokTransferDetailPageProps {
  stokTransferId?: number;
  onNavigate?: (path: string) => void;
}

export const StokTransferDetailPage: React.FC<StokTransferDetailPageProps> = ({
  stokTransferId,
  onNavigate,
}) => {
  const { t, currentLanguage } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const effectiveId = stokTransferId ?? (id ? Number(id) : undefined);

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

  const [transfer, setTransfer] = useState<StokTransfer | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const [targetStatus, setTargetStatus] = useState<TargetTransferStatus | null>(
    null,
  );
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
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
      const [trfRes, userRes] = await Promise.all([
        stokTransferService.getById(effectiveId),
        userService.getAll(),
      ]);

      if (!trfRes.isLive) {
        setIsServerDown(true);
        return;
      }
      if (trfRes.notFound || !trfRes.data) {
        setNotFound(true);
        return;
      }

      setTransfer(trfRes.data);
      if (userRes.isLive && userRes.data.length > 0) {
        setUsers(userRes.data);
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [effectiveId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleStatusConfirm = async (approvedBy: number) => {
    if (!transfer || !targetStatus) return;
    setIsUpdatingStatus(true);
    setStatusError(null);

    try {
      const updated = await stokTransferService.updateStatus(
        transfer.id_stok_transfer,
        {
          status: targetStatus,
          approved_by: approvedBy,
        },
      );
      setTransfer(updated);
      setTargetStatus(null);
      setToastMessage(t.stokTransfers.toastStatusSuccess);
      setTimeout(() => setToastMessage(null), 3500);
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : t.users.toastErrorNetwork,
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12 animate-in fade-in duration-300">
        <StokTransferDetailSkeleton />
      </div>
    );
  }

  if (isServerDown) {
    return <Server502 onRetry={loadDetail} />;
  }

  if (notFound || !transfer) {
    return (
      <div className="p-8 rounded-2xl border border-border/70 bg-card/80 text-center space-y-4 max-w-lg mx-auto mt-10">
        <div className="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-foreground">
            {t.stokTransfers.notFoundTitle}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t.stokTransfers.notFoundDesc}
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleNavigate("/inventory/stok-transfers")}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.stokTransfers.btnBack}</span>
        </button>
      </div>
    );
  }

  const canApprove = transfer.status_transfer === "draft";
  const canComplete =
    transfer.status_transfer === "draft" ||
    transfer.status_transfer === "approved";
  const canCancel =
    transfer.status_transfer === "draft" ||
    transfer.status_transfer === "approved";

  const items = transfer.StokTransferItem ?? [];

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-xl animate-in slide-in-from-bottom-4 duration-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header & Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => handleNavigate("/inventory/stok-transfers")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.stokTransfers.btnBack}</span>
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {transfer.transfer_code}
            </h1>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getTransferStatusBadgeClass(
                transfer.status_transfer,
              )}`}
            >
              {getTransferStatusLabel(transfer.status_transfer, currentLanguage)}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {t.stokTransfers.detailSubtitle}
          </p>
        </div>

        {(canApprove || canComplete || canCancel) && (
          <div className="flex flex-wrap items-center gap-2">
            {canApprove && (
              <button
                type="button"
                onClick={() => {
                  setStatusError(null);
                  setTargetStatus("approved");
                }}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t.stokTransfers.actionApprove}</span>
              </button>
            )}
            {canComplete && (
              <button
                type="button"
                onClick={() => {
                  setStatusError(null);
                  setTargetStatus("completed");
                }}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                <PackageCheck className="w-3.5 h-3.5" />
                <span>{t.stokTransfers.actionComplete}</span>
              </button>
            )}
            {canCancel && (
              <button
                type="button"
                onClick={() => {
                  setStatusError(null);
                  setTargetStatus("cancelled");
                }}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-destructive/40 bg-destructive/10 hover:bg-destructive hover:text-white text-destructive text-xs font-semibold transition-colors cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>{t.stokTransfers.actionCancel}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 3 Info Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl border border-border/70 bg-card/80 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-foreground">
              {t.stokTransfers.cardTransferInfo}
            </h2>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokTransfers.labelTransferCode}
              </span>
              <span className="font-mono font-semibold text-foreground">
                {transfer.transfer_code}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokTransfers.labelTransferDate}
              </span>
              <span className="font-medium text-foreground">
                {formatMovementDateTime(transfer.transfer_date, currentLanguage)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground">
                {t.stokTransfers.labelStatus}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getTransferStatusBadgeClass(
                  transfer.status_transfer,
                )}`}
              >
                {getTransferStatusLabel(
                  transfer.status_transfer,
                  currentLanguage,
                )}
              </span>
            </div>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-border/70 bg-card/80 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Warehouse className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-foreground">
              {t.stokTransfers.cardRouteInfo}
            </h2>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokTransfers.labelWarehouseFrom}
              </span>
              <span className="font-semibold text-foreground text-right">
                {transfer.WarehousesFrom?.wirehouse_name ||
                  `#${transfer.warehouse_from}`}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokTransfers.labelWarehouseTo}
              </span>
              <span className="font-semibold text-foreground text-right">
                {transfer.WarehousesTo?.wirehouse_name ||
                  `#${transfer.warehouse_to}`}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground">
                {t.stokTransfers.labelOutlet}
              </span>
              <span className="font-medium text-foreground">
                {transfer.Outlet?.outlet_name || `#${transfer.outlet_id}`}
              </span>
            </div>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-border/70 bg-card/80 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-foreground">
              {t.stokTransfers.cardApprovalInfo}
            </h2>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokTransfers.colCreator}
              </span>
              <span className="font-semibold text-foreground">
                {transfer.CreatedByUsr?.name || `#${transfer.created_by}`}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokTransfers.labelApprovedBy}
              </span>
              <span className="font-medium text-foreground">
                {transfer.ApprovedByUsr?.name ||
                  (transfer.approved_by ? `#${transfer.approved_by}` : "—")}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground">
                {t.stokTransfers.labelApprovedAt}
              </span>
              <span className="font-medium text-foreground">
                {isValidYearDate(transfer.approved_at)
                  ? formatMovementDateTime(transfer.approved_at, currentLanguage)
                  : "—"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Notes */}
      <div className="p-4 rounded-2xl border border-border/70 bg-card/80 text-xs space-y-1">
        <span className="font-semibold text-muted-foreground block">
          {t.stokTransfers.labelNotes}
        </span>
        <p className="text-foreground">
          {transfer.notes || t.stokTransfers.noNotes}
        </p>
      </div>

      {/* Items Table */}
      <div className="rounded-2xl border border-border/70 bg-card/80 overflow-hidden">
        <div className="flex items-center gap-2.5 px-5 py-4 border-b border-border/60">
          <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center text-foreground">
            <Boxes className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-bold text-foreground">
            {t.stokTransfers.cardItemsList} ({items.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 text-muted-foreground border-b border-border/60">
              <tr>
                <th className="py-3 px-4 font-semibold">
                  {t.stokTransfers.colNo}
                </th>
                <th className="py-3 px-4 font-semibold">
                  {t.stokTransfers.colItemIngredient}
                </th>
                <th className="py-3 px-4 font-semibold text-right">
                  {t.stokTransfers.colItemQty}
                </th>
                <th className="py-3 px-4 font-semibold">
                  {t.stokTransfers.colItemRemarks}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {items.map((item, idx) => {
                const unitLabel =
                  item.Unit?.short_name || item.Unit?.unit_code || "";
                const qtyVal = parseDecimal(item.qty);
                return (
                  <tr
                    key={item.id_stok_transfer_item}
                    className="hover:bg-muted/20"
                  >
                    <td className="py-3 px-4 font-mono text-muted-foreground">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-foreground block">
                        {item.Ingredient?.ingre_name ||
                          `Ingredient #${item.ingredient_id}`}
                      </span>
                      {item.Ingredient?.ingre_code && (
                        <span className="text-[11px] font-mono text-muted-foreground">
                          {item.Ingredient.ingre_code}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums text-foreground">
                      {qtyVal.toLocaleString(
                        currentLanguage === "id" ? "id-ID" : "en-US",
                      )}{" "}
                      {unitLabel}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {item.remarks || "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Status Update Modal */}
      <StokTransferStatusModal
        isOpen={targetStatus !== null}
        targetStatus={targetStatus}
        transferCode={transfer.transfer_code}
        users={users}
        isSubmitting={isUpdatingStatus}
        errorMsg={statusError}
        onClose={() => setTargetStatus(null)}
        onConfirm={handleStatusConfirm}
      />
    </div>
  );
};
