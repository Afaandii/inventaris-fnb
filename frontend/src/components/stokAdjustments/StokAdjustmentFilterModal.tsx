import React, { useState, useEffect } from "react";
import {
  X,
  Filter,
  RotateCcw,
  Check,
  Warehouse,
  Boxes,
  ArrowUpDown,
  Calendar,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type {
  AdjustmentDirectionFilter,
  StokAdjustmentFilterCriteria,
} from "@/types/stokAdjustment";
import type { Wirehouse } from "@/types/wirehouse";
import type { Ingredient } from "@/types/ingredient";

interface StokAdjustmentFilterModalProps {
  isOpen: boolean;
  criteria: StokAdjustmentFilterCriteria;
  wirehouses: Wirehouse[];
  ingredients: Ingredient[];
  onClose: () => void;
  onApply: (criteria: StokAdjustmentFilterCriteria) => void;
  onReset: () => void;
}

export const defaultStokAdjustmentFilterCriteria: StokAdjustmentFilterCriteria =
  {
    wirehouseId: "all",
    ingredientId: "all",
    direction: "all",
    dateFrom: "",
    dateTo: "",
  };

export const StokAdjustmentFilterModal: React.FC<
  StokAdjustmentFilterModalProps
> = ({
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
  const [direction, setDirection] = useState<AdjustmentDirectionFilter>(
    criteria.direction,
  );
  const [dateFrom, setDateFrom] = useState(criteria.dateFrom);
  const [dateTo, setDateTo] = useState(criteria.dateTo);

  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWirehouseId(criteria.wirehouseId);
      setIngredientId(criteria.ingredientId);
      setDirection(criteria.direction);
      setDateFrom(criteria.dateFrom);
      setDateTo(criteria.dateTo);
    }
  }, [isOpen, criteria]);

  if (!isOpen) return null;

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    onApply({
      wirehouseId,
      ingredientId,
      direction,
      dateFrom,
      dateTo,
    });
    onClose();
  };

  const handleReset = () => {
    setWirehouseId("all");
    setIngredientId("all");
    setDirection("all");
    setDateFrom("");
    setDateTo("");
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
                {t.stokAdjustments.filterTitle}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t.stokAdjustments.filterSubtitle}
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

        {/* Form */}
        <form onSubmit={handleApply} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Warehouse className="w-3.5 h-3.5 text-muted-foreground" />
              <span>{t.stokAdjustments.filterWarehouse}</span>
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
              <option value="all">{t.stokAdjustments.filterAllWarehouses}</option>
              {wirehouses.map((wh) => (
                <option key={wh.id_wirehouse} value={wh.id_wirehouse}>
                  {wh.wirehouse_name} ({wh.wirehouse_code})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Boxes className="w-3.5 h-3.5 text-muted-foreground" />
              <span>{t.stokAdjustments.filterIngredient}</span>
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
              <option value="all">
                {t.stokAdjustments.filterAllIngredients}
              </option>
              {ingredients.map((ing) => (
                <option key={ing.id_ingredient} value={ing.id_ingredient}>
                  {ing.ingre_name} ({ing.ingre_code})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground" />
              <span>{t.stokAdjustments.filterDirection}</span>
            </label>
            <select
              value={direction}
              onChange={(e) =>
                setDirection(e.target.value as AdjustmentDirectionFilter)
              }
              className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="all">{t.stokAdjustments.filterAll}</option>
              <option value="positive">{t.stokAdjustments.dirPositive}</option>
              <option value="negative">{t.stokAdjustments.dirNegative}</option>
              <option value="zero">{t.stokAdjustments.dirZero}</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.stokAdjustments.filterDateFrom}</span>
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.stokAdjustments.filterDateTo}</span>
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-border/60">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border/70 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.stokAdjustments.filterReset}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-border/70 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
              >
                {t.stokAdjustments.btnCancel}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-sm hover:bg-primary/90 transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{t.stokAdjustments.filterApply}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
