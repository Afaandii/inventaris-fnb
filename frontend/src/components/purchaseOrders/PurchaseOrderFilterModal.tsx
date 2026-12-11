import React, { useState } from "react";
import {
  X,
  Filter,
  RotateCcw,
  Check,
  Calendar,
  Truck,
  Warehouse,
  Activity,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { Supplier } from "@/types/ingredient";
import type { Wirehouse } from "@/types/wirehouse";
import type {
  PurchaseOrderFilterCriteria,
  PurchaseStatus,
} from "@/types/purchaseOrder";

interface PurchaseOrderFilterModalProps {
  isOpen: boolean;
  criteria: PurchaseOrderFilterCriteria;
  suppliers: Supplier[];
  warehouses: Wirehouse[];
  onClose: () => void;
  onApply: (criteria: PurchaseOrderFilterCriteria) => void;
  onReset: () => void;
}

export const PurchaseOrderFilterModal: React.FC<
  PurchaseOrderFilterModalProps
> = ({
  isOpen,
  criteria,
  suppliers,
  warehouses,
  onClose,
  onApply,
  onReset,
}) => {
  if (!isOpen) return null;

  return (
    <PurchaseOrderFilterModalContent
      criteria={criteria}
      suppliers={suppliers}
      warehouses={warehouses}
      onClose={onClose}
      onApply={onApply}
      onReset={onReset}
    />
  );
};

const PurchaseOrderFilterModalContent: React.FC<
  Omit<PurchaseOrderFilterModalProps, "isOpen">
> = ({ criteria, suppliers, warehouses, onClose, onApply, onReset }) => {
  const { t } = useTranslation();

  const [dateFrom, setDateFrom] = useState(criteria.dateFrom || "");
  const [dateTo, setDateTo] = useState(criteria.dateTo || "");
  const [supplierId, setSupplierId] = useState<number | "all">(
    criteria.supplierId ?? "all",
  );
  const [warehouseId, setWarehouseId] = useState<number | "all">(
    criteria.warehouseId ?? "all",
  );
  const [status, setStatus] = useState<"all" | PurchaseStatus>(
    criteria.status ?? "all",
  );

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    onApply({
      dateFrom,
      dateTo,
      supplierId,
      warehouseId,
      status,
    });
    onClose();
  };

  const handleReset = () => {
    setDateFrom("");
    setDateTo("");
    setSupplierId("all");
    setWarehouseId("all");
    setStatus("all");
    onReset();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      <div className="relative w-full max-w-lg rounded-2xl border border-border/80 bg-popover text-popover-foreground shadow-2xl animate-in zoom-in-95 fade-in duration-200 overflow-hidden">
        <div className="flex items-center justify-between border-b border-border/70 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <Filter className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">
                {t.purchaseOrders.filterTitle}
              </h3>
              <p className="text-[11px] text-muted-foreground">
                {t.purchaseOrders.filterSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleApply} className="p-6 space-y-4">
          {/* Date Range */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
              <span>{t.purchaseOrders.filterDateRange}</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[11px] text-muted-foreground block mb-1">
                  {t.purchaseOrders.filterDateFrom}
                </span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <span className="text-[11px] text-muted-foreground block mb-1">
                  {t.purchaseOrders.filterDateTo}
                </span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>
          </div>

          {/* Supplier & Warehouse */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.purchaseOrders.filterSupplier}</span>
              </label>
              <select
                value={supplierId}
                onChange={(e) =>
                  setSupplierId(
                    e.target.value === "all" ? "all" : Number(e.target.value),
                  )
                }
                className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">
                  {t.purchaseOrders.filterAllSuppliers}
                </option>
                {suppliers.map((s) => (
                  <option key={s.id_supplier} value={s.id_supplier}>
                    {s.supplier_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Warehouse className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.purchaseOrders.filterWarehouse}</span>
              </label>
              <select
                value={warehouseId}
                onChange={(e) =>
                  setWarehouseId(
                    e.target.value === "all" ? "all" : Number(e.target.value),
                  )
                }
                className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">
                  {t.purchaseOrders.filterAllWarehouses}
                </option>
                {warehouses.map((w) => (
                  <option key={w.id_wirehouse} value={w.id_wirehouse}>
                    {w.wirehouse_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Status */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-muted-foreground" />
              <span>{t.purchaseOrders.filterStatus}</span>
            </label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "all" | PurchaseStatus)
              }
              className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">{t.purchaseOrders.filterAllStatus}</option>
              <option value="draft">{t.purchaseOrders.statusDraft}</option>
              <option value="pending">{t.purchaseOrders.statusPending}</option>
              <option value="approved">
                {t.purchaseOrders.statusApproved}
              </option>
              <option value="partially_received">
                {t.purchaseOrders.statusPartiallyReceived}
              </option>
              <option value="completed">
                {t.purchaseOrders.statusCompleted}
              </option>
              <option value="rejected">
                {t.purchaseOrders.statusRejected}
              </option>
              <option value="cancelled">
                {t.purchaseOrders.statusCancelled}
              </option>
            </select>
          </div>

          <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border/80 bg-card hover:bg-muted text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.purchaseOrders.filterReset}</span>
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{t.purchaseOrders.filterApply}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
