import React, { useState, useEffect } from "react";
import {
  X,
  CheckCircle2,
  PackageCheck,
  Ban,
  UserCheck,
  AlertCircle,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { User } from "@/types/user";

export type TargetTransferStatus = "approved" | "completed" | "cancelled";

interface StokTransferStatusModalProps {
  isOpen: boolean;
  targetStatus: TargetTransferStatus | null;
  transferCode: string;
  users: User[];
  isSubmitting: boolean;
  errorMsg: string | null;
  onClose: () => void;
  onConfirm: (approvedBy: number) => void;
}

export const StokTransferStatusModal: React.FC<
  StokTransferStatusModalProps
> = ({
  isOpen,
  targetStatus,
  transferCode,
  users,
  isSubmitting,
  errorMsg,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();
  const [approvedBy, setApprovedBy] = useState<number>(0);

  useEffect(() => {
    if (isOpen) {
      const firstActive = users.find((u) => u.is_active) ?? users[0];
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setApprovedBy(firstActive ? firstActive.id_user : 0);
    }
  }, [isOpen, users]);

  if (!isOpen || !targetStatus) return null;

  const title =
    targetStatus === "approved"
      ? t.stokTransfers.statusModalTitleApprove
      : targetStatus === "completed"
        ? t.stokTransfers.statusModalTitleComplete
        : t.stokTransfers.statusModalTitleCancel;

  const description =
    targetStatus === "approved"
      ? t.stokTransfers.statusModalDescApprove
      : targetStatus === "completed"
        ? t.stokTransfers.statusModalDescComplete
        : t.stokTransfers.statusModalDescCancel;

  const Icon =
    targetStatus === "approved"
      ? CheckCircle2
      : targetStatus === "completed"
        ? PackageCheck
        : Ban;

  const accentClass =
    targetStatus === "approved"
      ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
      : targetStatus === "completed"
        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        : "bg-destructive/10 text-destructive";

  const btnClass =
    targetStatus === "cancelled"
      ? "bg-destructive hover:bg-destructive/90 text-white"
      : targetStatus === "completed"
        ? "bg-emerald-600 hover:bg-emerald-700 text-white"
        : "bg-primary hover:bg-primary/90 text-primary-foreground";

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
              className={`flex items-center justify-center w-9 h-9 rounded-xl ${accentClass}`}
            >
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">{title}</h3>
              <p className="text-xs font-mono text-muted-foreground mt-0.5">
                {transferCode}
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
            {description}
          </p>

          {errorMsg && (
            <div className="flex items-start gap-2 p-3 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <UserCheck className="w-3.5 h-3.5 text-muted-foreground" />
              <span>{t.stokTransfers.statusModalApproverLabel}</span>
            </label>
            <select
              value={approvedBy}
              onChange={(e) => setApprovedBy(Number(e.target.value))}
              required
              className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value={0}>{t.stokTransfers.placeholderUser}</option>
              {users.map((u) => (
                <option key={u.id_user} value={u.id_user}>
                  {u.name} (@{u.username})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-border/70 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
            >
              {t.stokTransfers.btnCancel}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || approvedBy <= 0}
              className={`px-4 py-2 rounded-xl text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 cursor-pointer ${btnClass}`}
            >
              {isSubmitting
                ? t.stokTransfers.statusModalProcessing
                : t.stokTransfers.statusModalConfirm}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
