import React, { useState } from "react";
import {
  X,
  Filter,
  RotateCcw,
  Check,
  Calendar,
  Store,
  UtensilsCrossed,
  Activity,
  CreditCard,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { Outlet } from "@/types/outlet";
import type {
  OrderPaymentStatus,
  OrderStatus,
  OrderType,
  SalesOrderFilterCriteria,
} from "@/types/salesOrder";

interface SalesOrderFilterModalProps {
  isOpen: boolean;
  criteria: SalesOrderFilterCriteria;
  outlets: Outlet[];
  onClose: () => void;
  onApply: (criteria: SalesOrderFilterCriteria) => void;
  onReset: () => void;
}

export const SalesOrderFilterModal: React.FC<SalesOrderFilterModalProps> = ({
  isOpen,
  criteria,
  outlets,
  onClose,
  onApply,
  onReset,
}) => {
  if (!isOpen) return null;

  return (
    <SalesOrderFilterModalContent
      criteria={criteria}
      outlets={outlets}
      onClose={onClose}
      onApply={onApply}
      onReset={onReset}
    />
  );
};

const SalesOrderFilterModalContent: React.FC<
  Omit<SalesOrderFilterModalProps, "isOpen">
> = ({ criteria, outlets, onClose, onApply, onReset }) => {
  const { t } = useTranslation();

  const [dateFrom, setDateFrom] = useState(criteria.dateFrom || "");
  const [dateTo, setDateTo] = useState(criteria.dateTo || "");
  const [outletId, setOutletId] = useState<number | "all">(
    criteria.outletId ?? "all",
  );
  const [orderType, setOrderType] = useState<"all" | OrderType>(
    criteria.orderType ?? "all",
  );
  const [status, setStatus] = useState<"all" | OrderStatus>(
    criteria.status ?? "all",
  );
  const [paymentStatus, setPaymentStatus] = useState<"all" | OrderPaymentStatus>(
    criteria.paymentStatus ?? "all",
  );

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    onApply({
      dateFrom,
      dateTo,
      outletId,
      orderType,
      status,
      paymentStatus,
    });
    onClose();
  };

  const handleReset = () => {
    setDateFrom("");
    setDateTo("");
    setOutletId("all");
    setOrderType("all");
    setStatus("all");
    setPaymentStatus("all");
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
              {t.salesOrders.filterTitle}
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
                {t.salesOrders.filterDateFrom}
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
                {t.salesOrders.filterDateTo}
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1.5">
              <Store className="w-3.5 h-3.5" />
              {t.salesOrders.filterOutlet}
            </label>
            <select
              value={outletId}
              onChange={(e) =>
                setOutletId(
                  e.target.value === "all" ? "all" : Number(e.target.value),
                )
              }
              className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">{t.salesOrders.filterAllOutlets}</option>
              {outlets.map((o) => (
                <option key={o.id_outlet} value={o.id_outlet}>
                  {o.outlet_name} ({o.outlet_code})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1.5">
                <UtensilsCrossed className="w-3.5 h-3.5" />
                {t.salesOrders.filterOrderType}
              </label>
              <select
                value={orderType}
                onChange={(e) =>
                  setOrderType(e.target.value as "all" | OrderType)
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">{t.salesOrders.filterAllTypes}</option>
                <option value="dine_in">{t.salesOrders.typeDineIn}</option>
                <option value="takeaway">{t.salesOrders.typeTakeaway}</option>
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1.5">
                <Activity className="w-3.5 h-3.5" />
                {t.salesOrders.filterOrderStatus}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "all" | OrderStatus)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">{t.salesOrders.filterAllStatuses}</option>
                <option value="draft">{t.salesOrders.statusDraft}</option>
                <option value="confirmed">{t.salesOrders.statusConfirmed}</option>
                <option value="processing">
                  {t.salesOrders.statusProcessing}
                </option>
                <option value="ready">{t.salesOrders.statusReady}</option>
                <option value="completed">{t.salesOrders.statusCompleted}</option>
                <option value="cancelled">{t.salesOrders.statusCancelled}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1.5">
              <CreditCard className="w-3.5 h-3.5" />
              {t.salesOrders.filterPaymentStatus}
            </label>
            <select
              value={paymentStatus}
              onChange={(e) =>
                setPaymentStatus(e.target.value as "all" | OrderPaymentStatus)
              }
              className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">
                {t.salesOrders.filterAllPaymentStatuses}
              </option>
              <option value="unpaid">{t.salesOrders.paymentUnpaid}</option>
              <option value="partial">{t.salesOrders.paymentPartial}</option>
              <option value="paid">{t.salesOrders.paymentPaid}</option>
              <option value="refunded">{t.salesOrders.paymentRefunded}</option>
              <option value="cancelled">
                {t.salesOrders.paymentCancelled}
              </option>
            </select>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-border/60">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-xl transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.salesOrders.filterReset}
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium rounded-xl border border-border hover:bg-muted/60 transition-colors"
              >
                {t.salesOrders.btnCancel}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
              >
                <Check className="w-3.5 h-3.5" />
                {t.salesOrders.filterApply}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
