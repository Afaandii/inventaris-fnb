import React, { useState } from "react";
import {
  X,
  Filter,
  RotateCcw,
  Check,
  Calendar,
  Receipt,
  Package,
  Activity,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { OrderStatus, SalesOrder } from "@/types/salesOrder";
import type { Product } from "@/types/product";
import type { SalesOrderItemFilterCriteria } from "@/types/salesOrderItem";

interface SalesOrderItemFilterModalProps {
  isOpen: boolean;
  criteria: SalesOrderItemFilterCriteria;
  salesOrders: SalesOrder[];
  products: Product[];
  onClose: () => void;
  onApply: (criteria: SalesOrderItemFilterCriteria) => void;
  onReset: () => void;
}

export const SalesOrderItemFilterModal: React.FC<
  SalesOrderItemFilterModalProps
> = ({
  isOpen,
  criteria,
  salesOrders,
  products,
  onClose,
  onApply,
  onReset,
}) => {
  if (!isOpen) return null;

  return (
    <SalesOrderItemFilterModalContent
      criteria={criteria}
      salesOrders={salesOrders}
      products={products}
      onClose={onClose}
      onApply={onApply}
      onReset={onReset}
    />
  );
};

const SalesOrderItemFilterModalContent: React.FC<
  Omit<SalesOrderItemFilterModalProps, "isOpen">
> = ({ criteria, salesOrders, products, onClose, onApply, onReset }) => {
  const { t } = useTranslation();

  const [dateFrom, setDateFrom] = useState(criteria.dateFrom || "");
  const [dateTo, setDateTo] = useState(criteria.dateTo || "");
  const [salesOrderId, setSalesOrderId] = useState<number | "all">(
    criteria.salesOrderId ?? "all",
  );
  const [productId, setProductId] = useState<number | "all">(
    criteria.productId ?? "all",
  );
  const [orderStatus, setOrderStatus] = useState<"all" | OrderStatus>(
    criteria.orderStatus ?? "all",
  );

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    onApply({
      dateFrom,
      dateTo,
      salesOrderId,
      productId,
      orderStatus,
    });
    onClose();
  };

  const handleReset = () => {
    setDateFrom("");
    setDateTo("");
    setSalesOrderId("all");
    setProductId("all");
    setOrderStatus("all");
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
              {t.salesOrderItems.filterTitle}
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
                {t.salesOrderItems.filterDateFrom}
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
                {t.salesOrderItems.filterDateTo}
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
              <Receipt className="w-3.5 h-3.5" />
              {t.salesOrderItems.filterSalesOrder}
            </label>
            <select
              value={salesOrderId}
              onChange={(e) =>
                setSalesOrderId(
                  e.target.value === "all" ? "all" : Number(e.target.value),
                )
              }
              className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">{t.salesOrderItems.filterAllOrders}</option>
              {salesOrders.map((o) => (
                <option key={o.id_sales_order} value={o.id_sales_order}>
                  {o.order_number} — {o.customer_name || "Guest"}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1.5">
              <Package className="w-3.5 h-3.5" />
              {t.salesOrderItems.filterProduct}
            </label>
            <select
              value={productId}
              onChange={(e) =>
                setProductId(
                  e.target.value === "all" ? "all" : Number(e.target.value),
                )
              }
              className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">{t.salesOrderItems.filterAllProducts}</option>
              {products.map((p) => (
                <option key={p.id_product} value={p.id_product}>
                  {p.prod_name} ({p.prod_code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1.5">
              <Activity className="w-3.5 h-3.5" />
              {t.salesOrderItems.filterOrderStatus}
            </label>
            <select
              value={orderStatus}
              onChange={(e) =>
                setOrderStatus(e.target.value as "all" | OrderStatus)
              }
              className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">
                {t.salesOrderItems.filterAllStatuses}
              </option>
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

          <div className="flex items-center justify-between pt-3 border-t border-border/60">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-xl transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.salesOrderItems.filterReset}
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
                {t.salesOrderItems.filterApply}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
