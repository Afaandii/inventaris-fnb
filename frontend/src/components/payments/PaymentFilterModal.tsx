import React, { useState } from "react";
import {
  X,
  Filter,
  RotateCcw,
  Check,
  Calendar,
  CreditCard,
  Building2,
  Activity,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type {
  PaymentFilterCriteria,
  PaymentMethod,
  PaymentProvider,
  PaymentStatus,
} from "@/types/payment";

interface PaymentFilterModalProps {
  isOpen: boolean;
  criteria: PaymentFilterCriteria;
  onClose: () => void;
  onApply: (criteria: PaymentFilterCriteria) => void;
  onReset: () => void;
}

export const PaymentFilterModal: React.FC<PaymentFilterModalProps> = ({
  isOpen,
  criteria,
  onClose,
  onApply,
  onReset,
}) => {
  if (!isOpen) return null;

  return (
    <PaymentFilterModalContent
      criteria={criteria}
      onClose={onClose}
      onApply={onApply}
      onReset={onReset}
    />
  );
};

const PaymentFilterModalContent: React.FC<
  Omit<PaymentFilterModalProps, "isOpen">
> = ({ criteria, onClose, onApply, onReset }) => {
  const { t } = useTranslation();

  const [dateFrom, setDateFrom] = useState(criteria.dateFrom || "");
  const [dateTo, setDateTo] = useState(criteria.dateTo || "");
  const [method, setMethod] = useState<"all" | PaymentMethod>(
    criteria.method ?? "all",
  );
  const [provider, setProvider] = useState<"all" | PaymentProvider>(
    criteria.provider ?? "all",
  );
  const [status, setStatus] = useState<"all" | PaymentStatus>(
    criteria.status ?? "all",
  );

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    onApply({
      dateFrom,
      dateTo,
      method,
      provider,
      status,
    });
    onClose();
  };

  const handleReset = () => {
    setDateFrom("");
    setDateTo("");
    setMethod("all");
    setProvider("all");
    setStatus("all");
    onReset();
    onClose();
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
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Filter className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-foreground">
              {t.payments.filterTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleApply} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1.5">
                <Calendar className="w-3.5 h-3.5" />
                {t.payments.filterDateFrom}
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1.5">
                <Calendar className="w-3.5 h-3.5" />
                {t.payments.filterDateTo}
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1.5">
                <CreditCard className="w-3.5 h-3.5" />
                {t.payments.filterMethod}
              </label>
              <select
                value={method}
                onChange={(e) =>
                  setMethod(e.target.value as "all" | PaymentMethod)
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">{t.payments.filterAllMethods}</option>
                <option value="cash">{t.payments.methodCash}</option>
                <option value="qris">{t.payments.methodQris}</option>
                <option value="bank_transfer">
                  {t.payments.methodBankTransfer}
                </option>
                <option value="debit_card">{t.payments.methodDebitCard}</option>
                <option value="credit_card">
                  {t.payments.methodCreditCard}
                </option>
                <option value="e_wallet">{t.payments.methodEWallet}</option>
                <option value="card">{t.payments.methodCard}</option>
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1.5">
                <Building2 className="w-3.5 h-3.5" />
                {t.payments.filterProvider}
              </label>
              <select
                value={provider}
                onChange={(e) =>
                  setProvider(e.target.value as "all" | PaymentProvider)
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">{t.payments.filterAllProviders}</option>
                <option value="manual">{t.payments.providerManual}</option>
                <option value="midtrans">{t.payments.providerMidtrans}</option>
                <option value="xendit">{t.payments.providerXendit}</option>
                <option value="tripay">{t.payments.providerTripay}</option>
                <option value="doku">{t.payments.providerDoku}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1.5">
              <Activity className="w-3.5 h-3.5" />
              {t.payments.filterStatus}
            </label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "all" | PaymentStatus)
              }
              className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">{t.payments.filterAllStatuses}</option>
              <option value="paid">{t.payments.statusPaid}</option>
              <option value="pending">{t.payments.statusPending}</option>
              <option value="failed">{t.payments.statusFailed}</option>
              <option value="cancelled">{t.payments.statusCancelled}</option>
              <option value="refunded">{t.payments.statusRefunded}</option>
            </select>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-border/60">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-xl transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.payments.filterReset}
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium rounded-xl border border-border hover:bg-muted/60 transition-colors"
              >
                {t.payments.btnCancel}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
              >
                <Check className="w-3.5 h-3.5" />
                {t.payments.filterApply}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
