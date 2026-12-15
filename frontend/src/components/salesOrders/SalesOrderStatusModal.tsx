import React, { useState } from "react";
import {
  X,
  Flame,
  BellRing,
  CheckCircle2,
  XCircle,
  UserCheck,
  AlertCircle,
  AlertTriangle,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { User } from "@/types/user";
import type { OrderStatus } from "@/types/salesOrder";

export type TargetSalesOrderStatus = Exclude<OrderStatus, "draft" | "confirmed">;

interface SalesOrderStatusModalProps {
  isOpen: boolean;
  targetStatus: TargetSalesOrderStatus | null;
  orderLabel: string;
  users: User[];
  isSubmitting: boolean;
  errorMsg: string | null;
  onClose: () => void;
  onConfirm: (userId: number) => void;
}

export const SalesOrderStatusModal: React.FC<SalesOrderStatusModalProps> = ({
  isOpen,
  targetStatus,
  orderLabel,
  users,
  isSubmitting,
  errorMsg,
  onClose,
  onConfirm,
}) => {
  if (!isOpen || !targetStatus) return null;

  return (
    <SalesOrderStatusModalContent
      targetStatus={targetStatus}
      orderLabel={orderLabel}
      users={users}
      isSubmitting={isSubmitting}
      errorMsg={errorMsg}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
};

const SalesOrderStatusModalContent: React.FC<
  Omit<SalesOrderStatusModalProps, "isOpen">
> = ({
  targetStatus,
  orderLabel,
  users,
  isSubmitting,
  errorMsg,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();

  const firstActive = users.find((u) => u.is_active) ?? users[0];
  const [userId, setUserId] = useState<number>(
    firstActive ? firstActive.id_user : 0,
  );

  if (!targetStatus) return null;

  const metaMap: Record<
    TargetSalesOrderStatus,
    {
      title: string;
      desc: string;
      warning?: string;
      Icon: React.ElementType;
      accent: string;
      btn: string;
    }
  > = {
    processing: {
      title: t.salesOrders.statusModalTitleProcessing,
      desc: t.salesOrders.statusModalDescProcessing,
      Icon: Flame,
      accent: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      btn: "bg-amber-600 hover:bg-amber-700 text-white",
    },
    ready: {
      title: t.salesOrders.statusModalTitleReady,
      desc: t.salesOrders.statusModalDescReady,
      Icon: BellRing,
      accent: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
      btn: "bg-sky-600 hover:bg-sky-700 text-white",
    },
    completed: {
      title: t.salesOrders.statusModalTitleCompleted,
      desc: t.salesOrders.statusModalDescCompleted,
      warning: t.salesOrders.statusModalWarningCompleted,
      Icon: CheckCircle2,
      accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      btn: "bg-emerald-600 hover:bg-emerald-700 text-white",
    },
    cancelled: {
      title: t.salesOrders.statusModalTitleCancelled,
      desc: t.salesOrders.statusModalDescCancelled,
      warning: t.salesOrders.statusModalWarningCancelled,
      Icon: XCircle,
      accent: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
      btn: "bg-rose-600 hover:bg-rose-700 text-white",
    },
  };

  const meta = metaMap[targetStatus];
  const StatusIcon = meta.Icon;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || userId <= 0 || isSubmitting) return;
    onConfirm(userId);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/60">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${meta.accent}`}
            >
              <StatusIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                {meta.title}
              </h3>
              <p className="text-xs text-muted-foreground font-mono">
                {orderLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {meta.desc.replace("{order}", orderLabel)}
          </p>

          {meta.warning && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{meta.warning}</span>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-xs text-destructive">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1.5">
              <UserCheck className="w-3.5 h-3.5" />
              {t.salesOrders.statusModalUserLabel}{" "}
              <span className="text-destructive">*</span>
            </label>
            <select
              value={userId}
              onChange={(e) => setUserId(Number(e.target.value))}
              required
              disabled={isSubmitting}
              className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value={0}>
                {t.salesOrders.statusModalUserPlaceholder}
              </option>
              {users.map((u) => (
                <option key={u.id_user} value={u.id_user}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium rounded-xl border border-border hover:bg-muted/60 transition-colors"
            >
              {t.salesOrders.btnCancel}
            </button>
            <button
              type="submit"
              disabled={!userId || isSubmitting}
              className={`px-4 py-2 text-xs font-semibold rounded-xl shadow-sm transition-colors disabled:opacity-50 ${meta.btn}`}
            >
              {isSubmitting
                ? t.salesOrders.statusModalProcessing
                : t.salesOrders.statusModalConfirm}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
