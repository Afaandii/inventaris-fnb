import React, { useState } from "react";
import {
  X,
  Send,
  CheckCircle2,
  XCircle,
  PackageCheck,
  UserCheck,
  AlertCircle,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { User } from "@/types/user";
import type { PurchaseStatus } from "@/types/purchaseOrder";

export type TargetPOStatus = Exclude<PurchaseStatus, "draft">;

interface PurchaseOrderStatusModalProps {
  isOpen: boolean;
  targetStatus: TargetPOStatus | null;
  poLabel: string;
  users: User[];
  isSubmitting: boolean;
  errorMsg: string | null;
  onClose: () => void;
  onConfirm: (approvedBy: number) => void;
}

export const PurchaseOrderStatusModal: React.FC<
  PurchaseOrderStatusModalProps
> = ({
  isOpen,
  targetStatus,
  poLabel,
  users,
  isSubmitting,
  errorMsg,
  onClose,
  onConfirm,
}) => {
  if (!isOpen || !targetStatus) return null;

  return (
    <PurchaseOrderStatusModalContent
      targetStatus={targetStatus}
      poLabel={poLabel}
      users={users}
      isSubmitting={isSubmitting}
      errorMsg={errorMsg}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
};

const PurchaseOrderStatusModalContent: React.FC<
  Omit<PurchaseOrderStatusModalProps, "isOpen">
> = ({
  targetStatus,
  poLabel,
  users,
  isSubmitting,
  errorMsg,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();

  const firstActive = users.find((u) => u.is_active) ?? users[0];
  const [approvedBy, setApprovedBy] = useState<number>(
    firstActive ? firstActive.id_user : 0,
  );

  if (!targetStatus) return null;

  const metaMap: Record<
    TargetPOStatus,
    {
      title: string;
      desc: string;
      Icon: React.ElementType;
      accent: string;
      btn: string;
    }
  > = {
    pending: {
      title: t.purchaseOrders.statusModalTitlePending,
      desc: t.purchaseOrders.statusModalDescPending,
      Icon: Send,
      accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      btn: "bg-amber-600 hover:bg-amber-700 text-white",
    },
    approved: {
      title: t.purchaseOrders.statusModalTitleApproved,
      desc: t.purchaseOrders.statusModalDescApproved,
      Icon: CheckCircle2,
      accent: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
      btn: "bg-primary hover:bg-primary/90 text-primary-foreground",
    },
    partially_received: {
      title: t.purchaseOrders.statusModalTitlePartial,
      desc: t.purchaseOrders.statusModalDescPartial,
      Icon: PackageCheck,
      accent: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
      btn: "bg-indigo-600 hover:bg-indigo-700 text-white",
    },
    completed: {
      title: t.purchaseOrders.statusModalTitleComplete,
      desc: t.purchaseOrders.statusModalDescComplete,
      Icon: CheckCircle2,
      accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      btn: "bg-emerald-600 hover:bg-emerald-700 text-white",
    },
    rejected: {
      title: t.purchaseOrders.statusModalTitleReject,
      desc: t.purchaseOrders.statusModalDescReject,
      Icon: XCircle,
      accent: "bg-destructive/10 text-destructive",
      btn: "bg-destructive hover:bg-destructive/90 text-destructive-foreground",
    },
    cancelled: {
      title: t.purchaseOrders.statusModalTitleCancel,
      desc: t.purchaseOrders.statusModalDescCancel,
      Icon: XCircle,
      accent: "bg-destructive/10 text-destructive",
      btn: "bg-destructive hover:bg-destructive/90 text-destructive-foreground",
    },
  };

  const meta = metaMap[targetStatus];
  const Icon = meta.Icon;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (approvedBy <= 0) return;
    onConfirm(approvedBy);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-border/60 bg-muted/30">
          <div className="flex items-center gap-3">
            <div
              className={`flex items-center justify-center w-9 h-9 rounded-xl ${meta.accent}`}
            >
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">
                {meta.title}
              </h3>
              <p className="text-xs font-mono text-muted-foreground mt-0.5">
                {poLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-muted-foreground leading-relaxed">
            {meta.desc}
          </p>

          {errorMsg && (
            <div className="flex items-start gap-2 p-3 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-muted-foreground" />
              <span>
                {t.purchaseOrders.labelApprover}{" "}
                <span className="text-destructive">*</span>
              </span>
            </label>
            <select
              value={approvedBy}
              onChange={(e) => setApprovedBy(Number(e.target.value))}
              required
              className="w-full h-10 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
            >
              <option value={0}>{t.purchaseOrders.placeholderApprover}</option>
              {users.map((u) => (
                <option key={u.id_user} value={u.id_user}>
                  {u.name} (@{u.username})
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-border/80 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer disabled:opacity-50"
            >
              {t.purchaseOrders.btnCancelModal}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || approvedBy <= 0}
              className={`px-4 py-2 rounded-xl text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 ${meta.btn}`}
            >
              {isSubmitting
                ? t.purchaseOrders.btnProcessing
                : t.purchaseOrders.btnConfirmStatus}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
