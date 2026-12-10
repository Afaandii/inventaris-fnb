import React, { useState } from "react";
import {
  X,
  Filter,
  RotateCcw,
  Check,
  Calendar,
  Package,
  Warehouse,
  Store,
  Activity,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { Product } from "@/types/product";
import type { Wirehouse } from "@/types/wirehouse";
import type { Outlet } from "@/types/outlet";
import type {
  ProductionFilterCriteria,
  ProductionStatus,
} from "@/types/production";

interface ProductionFilterModalProps {
  isOpen: boolean;
  criteria: ProductionFilterCriteria;
  products: Product[];
  warehouses: Wirehouse[];
  outlets: Outlet[];
  onClose: () => void;
  onApply: (criteria: ProductionFilterCriteria) => void;
  onReset: () => void;
}

export const ProductionFilterModal: React.FC<ProductionFilterModalProps> = ({
  isOpen,
  criteria,
  products,
  warehouses,
  outlets,
  onClose,
  onApply,
  onReset,
}) => {
  if (!isOpen) return null;

  return (
    <ProductionFilterModalContent
      criteria={criteria}
      products={products}
      warehouses={warehouses}
      outlets={outlets}
      onClose={onClose}
      onApply={onApply}
      onReset={onReset}
    />
  );
};

const ProductionFilterModalContent: React.FC<
  Omit<ProductionFilterModalProps, "isOpen">
> = ({
  criteria,
  products,
  warehouses,
  outlets,
  onClose,
  onApply,
  onReset,
}) => {
  const { t } = useTranslation();

  const [dateFrom, setDateFrom] = useState(criteria.dateFrom || "");
  const [dateTo, setDateTo] = useState(criteria.dateTo || "");
  const [productId, setProductId] = useState<number | "all">(
    criteria.productId ?? "all",
  );
  const [warehouseId, setWarehouseId] = useState<number | "all">(
    criteria.warehouseId ?? "all",
  );
  const [outletId, setOutletId] = useState<number | "all">(
    criteria.outletId ?? "all",
  );
  const [status, setStatus] = useState<"all" | ProductionStatus>(
    criteria.status ?? "all",
  );

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    onApply({
      dateFrom,
      dateTo,
      productId,
      warehouseId,
      outletId,
      status,
    });
    onClose();
  };

  const handleReset = () => {
    setDateFrom("");
    setDateTo("");
    setProductId("all");
    setWarehouseId("all");
    setOutletId("all");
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
                {t.productions.filterTitle}
              </h3>
              <p className="text-[11px] text-muted-foreground">
                {t.productions.filterSubtitle}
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
              <span>{t.productions.filterDateRange}</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[11px] text-muted-foreground block mb-1">
                  {t.productions.filterDateFrom}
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
                  {t.productions.filterDateTo}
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

          {/* Product & Outlet */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.productions.filterProduct}</span>
              </label>
              <select
                value={productId}
                onChange={(e) =>
                  setProductId(
                    e.target.value === "all" ? "all" : Number(e.target.value),
                  )
                }
                className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">{t.productions.filterAllProducts}</option>
                {products.map((p) => (
                  <option key={p.id_product} value={p.id_product}>
                    {p.prod_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.productions.filterOutlet}</span>
              </label>
              <select
                value={outletId}
                onChange={(e) =>
                  setOutletId(
                    e.target.value === "all" ? "all" : Number(e.target.value),
                  )
                }
                className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">{t.productions.filterAllOutlets}</option>
                {outlets.map((o) => (
                  <option key={o.id_outlet} value={o.id_outlet}>
                    {o.outlet_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Warehouse & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Warehouse className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.productions.filterWarehouse}</span>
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
                <option value="all">{t.productions.filterAllWarehouses}</option>
                {warehouses.map((w) => (
                  <option key={w.id_wirehouse} value={w.id_wirehouse}>
                    {w.wirehouse_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.productions.filterStatus}</span>
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "all" | ProductionStatus)
                }
                className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">{t.productions.filterAllStatus}</option>
                <option value="draft">{t.productions.statusDraft}</option>
                <option value="in_progress">
                  {t.productions.statusInProgress}
                </option>
                <option value="completed">
                  {t.productions.statusCompleted}
                </option>
                <option value="cancelled">
                  {t.productions.statusCancelled}
                </option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border/80 bg-card hover:bg-muted text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.productions.filterReset}</span>
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{t.productions.filterApply}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
