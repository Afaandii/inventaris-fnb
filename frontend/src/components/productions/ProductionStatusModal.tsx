import React, { useState } from "react";
import {
  X,
  Play,
  CheckCircle2,
  XCircle,
  UserCheck,
  AlertCircle,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { User } from "@/types/user";
import type { ProductionStatus } from "@/types/production";

export type TargetProductionStatus = Exclude<ProductionStatus, "draft">;

interface ProductionStatusModalProps {
  isOpen: boolean;
  targetStatus: TargetProductionStatus | null;
  batchLabel: string;
  users: User[];
  isSubmitting: boolean;
  errorMsg: string | null;
  onClose: () => void;
  onConfirm: (userId: number) => void;
}

export const ProductionStatusModal: React.FC<ProductionStatusModalProps> = ({
  isOpen,
  targetStatus,
  batchLabel,
  users,
  isSubmitting,
  errorMsg,
  onClose,
  onConfirm,
}) => {
  if (!isOpen || !targetStatus) return null;

  return (
    <ProductionStatusModalContent
      targetStatus={targetStatus}
      batchLabel={batchLabel}
      users={users}
      isSubmitting={isSubmitting}
      errorMsg={errorMsg}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
};

const ProductionStatusModalContent: React.FC<
  Omit<ProductionStatusModalProps, "isOpen">
> = ({
  targetStatus,
  batchLabel,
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

  const isComplete = targetStatus === "completed";
  const isCancel = targetStatus === "cancelled";

  const title = isComplete
    ? t.productions.statusModalTitleComplete
    : isCancel
      ? t.productions.statusModalTitleCancel
      : t.productions.statusModalTitleInProgress;

  const description = isComplete
    ? t.productions.statusModalDescComplete
    : isCancel
      ? t.productions.statusModalDescCancel
      : t.productions.statusModalDescInProgress;

  const Icon = isComplete ? CheckCircle2 : isCancel ? XCircle : Play;
  const accentClass = isComplete
    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
    : isCancel
      ? "bg-destructive/10 text-destructive"
      : "bg-blue-500/10 text-blue-600 dark:text-blue-400";

  const btnClass = isComplete
    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
    : isCancel
      ? "bg-destructive hover:bg-destructive/90 text-destructive-foreground"
      : "bg-primary hover:bg-primary/90 text-primary-foreground";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (userId <= 0) return;
    onConfirm(userId);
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
                {batchLabel}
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
            <div className="flex items-start gap-2 p-3 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-muted-foreground" />
              <span>
                {t.productions.labelActorUser}{" "}
                <span className="text-destructive">*</span>
              </span>
            </label>
            <select
              value={userId}
              onChange={(e) => setUserId(Number(e.target.value))}
              required
              className="w-full h-10 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
            >
              <option value={0}>{t.productions.placeholderActorUser}</option>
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
              {t.productions.btnCancelModal}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || userId <= 0}
              className={`px-4 py-2 rounded-xl text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 ${btnClass}`}
            >
              {isSubmitting
                ? t.productions.btnProcessing
                : t.productions.btnConfirmStatus}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
