import React, { useState, useEffect } from "react";
import {
  X,
  Filter,
  RotateCcw,
  Check,
  Warehouse,
  Boxes,
  ShieldAlert,
  CalendarClock,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type {
  StokBalanceFilterCriteria,
  StokBalanceStockStatusFilter,
  StokBalanceExpiryStatusFilter,
} from "@/types/stokBalance";
import type { Wirehouse } from "@/types/wirehouse";
import type { Ingredient } from "@/types/ingredient";

interface StokBalanceFilterModalProps {
  isOpen: boolean;
  criteria: StokBalanceFilterCriteria;
  wirehouses: Wirehouse[];
  ingredients: Ingredient[];
  onClose: () => void;
  onApply: (criteria: StokBalanceFilterCriteria) => void;
  onReset: () => void;
}

export const defaultStokBalanceFilterCriteria: StokBalanceFilterCriteria = {
  wirehouseId: "all",
  ingredientId: "all",
  stockStatus: "all",
  expiryStatus: "all",
};

export const StokBalanceFilterModal: React.FC<StokBalanceFilterModalProps> = ({
  isOpen,
  criteria,
  wirehouses,
  ingredients,
  onClose,
  onApply,
  onReset,
}) => {
  const { t } = useTranslation();

  const [wirehouseId, setWirehouseId] = useState<number | "all">(
    criteria.wirehouseId,
  );
  const [ingredientId, setIngredientId] = useState<number | "all">(
    criteria.ingredientId,
  );
  const [stockStatus, setStockStatus] =
    useState<StokBalanceStockStatusFilter>(criteria.stockStatus);
  const [expiryStatus, setExpiryStatus] =
    useState<StokBalanceExpiryStatusFilter>(criteria.expiryStatus);

  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWirehouseId(criteria.wirehouseId);
      setIngredientId(criteria.ingredientId);
      setStockStatus(criteria.stockStatus);
      setExpiryStatus(criteria.expiryStatus);
    }
  }, [isOpen, criteria]);

  if (!isOpen) return null;

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    onApply({
      wirehouseId,
      ingredientId,
      stockStatus,
      expiryStatus,
    });
    onClose();
  };

  const handleReset = () => {
    setWirehouseId("all");
    setIngredientId("all");
    setStockStatus("all");
    setExpiryStatus("all");
    onReset();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-lg rounded-2xl border border-border/80 bg-card shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-border/60 bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary/10 text-primary">
              <Filter className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">
                {t.stokBalances.filterTitle}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t.stokBalances.filterSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleApply} className="p-5 space-y-4">
          {/* Warehouse Select */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Warehouse className="w-3.5 h-3.5 text-muted-foreground" />
              <span>{t.stokBalances.filterWarehouse}</span>
            </label>
            <select
              value={wirehouseId}
              onChange={(e) =>
                setWirehouseId(
                  e.target.value === "all" ? "all" : Number(e.target.value),
                )
              }
              className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="all">{t.stokBalances.filterAllWarehouses}</option>
              {wirehouses.map((wh) => (
                <option key={wh.id_wirehouse} value={wh.id_wirehouse}>
                  {wh.wirehouse_name} ({wh.wirehouse_code})
                </option>
              ))}
            </select>
          </div>

          {/* Ingredient Select */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Boxes className="w-3.5 h-3.5 text-muted-foreground" />
              <span>{t.stokBalances.filterIngredient}</span>
            </label>
            <select
              value={ingredientId}
              onChange={(e) =>
                setIngredientId(
                  e.target.value === "all" ? "all" : Number(e.target.value),
                )
              }
              className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="all">{t.stokBalances.filterAllIngredients}</option>
              {ingredients.map((ing) => (
                <option key={ing.id_ingredient} value={ing.id_ingredient}>
                  {ing.ingre_name} ({ing.ingre_code})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Stock Availability Status */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <ShieldAlert className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.stokBalances.filterStockStatus}</span>
              </label>
              <select
                value={stockStatus}
                onChange={(e) =>
                  setStockStatus(e.target.value as StokBalanceStockStatusFilter)
                }
                className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="all">{t.stokBalances.filterAll}</option>
                <option value="safe">{t.stokBalances.stockSafe}</option>
                <option value="low">{t.stokBalances.stockLow}</option>
                <option value="empty">{t.stokBalances.stockEmpty}</option>
                <option value="has_reserved">
                  {t.stokBalances.filterHasReserved}
                </option>
              </select>
            </div>

            {/* Expiry FEFO Status */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <CalendarClock className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.stokBalances.filterExpiryStatus}</span>
              </label>
              <select
                value={expiryStatus}
                onChange={(e) =>
                  setExpiryStatus(
                    e.target.value as StokBalanceExpiryStatusFilter,
                  )
                }
                className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="all">{t.stokBalances.filterAll}</option>
                <option value="valid">{t.stokBalances.expirySafe}</option>
                <option value="expiring_soon">
                  {t.stokBalances.expirySoon}
                </option>
                <option value="expired">{t.stokBalances.expiryExpired}</option>
                <option value="no_expiry">{t.stokBalances.noExpiry}</option>
              </select>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-between pt-3 border-t border-border/60">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border/70 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.stokBalances.filterReset}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-border/70 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
              >
                {t.ingredients.btnCancel}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-sm hover:bg-primary/90 transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{t.stokBalances.filterApply}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
