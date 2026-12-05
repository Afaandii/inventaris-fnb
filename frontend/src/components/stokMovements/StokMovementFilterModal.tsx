import React, { useState, useEffect } from "react";
import {
  X,
  Filter,
  RotateCcw,
  Check,
  Warehouse,
  Boxes,
  ArrowLeftRight,
  FileText,
  Calendar,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type {
  MovementType,
  ReferenceType,
  StokMovementFilterCriteria,
} from "@/types/stokMovement";
import type { Wirehouse } from "@/types/wirehouse";
import type { Ingredient } from "@/types/ingredient";

interface StokMovementFilterModalProps {
  isOpen: boolean;
  criteria: StokMovementFilterCriteria;
  wirehouses: Wirehouse[];
  ingredients: Ingredient[];
  onClose: () => void;
  onApply: (criteria: StokMovementFilterCriteria) => void;
  onReset: () => void;
}

export const defaultStokMovementFilterCriteria: StokMovementFilterCriteria = {
  wirehouseId: "all",
  ingredientId: "all",
  movementType: "all",
  referenceType: "all",
  startDate: "",
  endDate: "",
};

export const StokMovementFilterModal: React.FC<
  StokMovementFilterModalProps
> = ({
  isOpen,
  criteria,
  wirehouses,
  ingredients,
  onClose,
  onApply,
  onReset,
}) => {
  const { t, currentLanguage } = useTranslation();

  const [wirehouseId, setWirehouseId] = useState<number | "all">(
    criteria.wirehouseId,
  );
  const [ingredientId, setIngredientId] = useState<number | "all">(
    criteria.ingredientId,
  );
  const [movementType, setMovementType] = useState<MovementType | "all">(
    criteria.movementType,
  );
  const [referenceType, setReferenceType] = useState<ReferenceType | "all">(
    criteria.referenceType,
  );
  const [startDate, setStartDate] = useState(criteria.startDate);
  const [endDate, setEndDate] = useState(criteria.endDate);

  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWirehouseId(criteria.wirehouseId);
      setIngredientId(criteria.ingredientId);
      setMovementType(criteria.movementType);
      setReferenceType(criteria.referenceType);
      setStartDate(criteria.startDate);
      setEndDate(criteria.endDate);
    }
  }, [isOpen, criteria]);

  if (!isOpen) return null;

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    onApply({
      wirehouseId,
      ingredientId,
      movementType,
      referenceType,
      startDate,
      endDate,
    });
    onClose();
  };

  const handleReset = () => {
    setWirehouseId("all");
    setIngredientId("all");
    setMovementType("all");
    setReferenceType("all");
    setStartDate("");
    setEndDate("");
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
                {t.stokMovements.filterTitle}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t.stokMovements.filterSubtitle}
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
              <span>{t.stokMovements.filterWarehouse}</span>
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
              <option value="all">{t.stokMovements.filterAllWarehouses}</option>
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
              <span>{t.stokMovements.filterIngredient}</span>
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
              <option value="all">{t.stokMovements.filterAllIngredients}</option>
              {ingredients.map((ing) => (
                <option key={ing.id_ingredient} value={ing.id_ingredient}>
                  {ing.ingre_name} ({ing.ingre_code})
                </option>
              ))}
            </select>
          </div>

          {/* Type & Reference Select */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <ArrowLeftRight className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.stokMovements.filterMovementType}</span>
              </label>
              <select
                value={movementType}
                onChange={(e) =>
                  setMovementType(e.target.value as MovementType | "all")
                }
                className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="all">{t.stokMovements.filterAll}</option>
                <option value="in">{t.stokMovements.typeIn}</option>
                <option value="out">{t.stokMovements.typeOut}</option>
                <option value="transfer">{t.stokMovements.typeTransfer}</option>
                <option value="adjustment">
                  {t.stokMovements.typeAdjustment}
                </option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <FileText className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.stokMovements.filterReferenceType}</span>
              </label>
              <select
                value={referenceType}
                onChange={(e) =>
                  setReferenceType(e.target.value as ReferenceType | "all")
                }
                className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="all">{t.stokMovements.filterAll}</option>
                <option value="good_receipt">
                  {currentLanguage === "id"
                    ? "Penerimaan Barang"
                    : "Good Receipt"}
                </option>
                <option value="stok_transfer">
                  {currentLanguage === "id" ? "Stok Transfer" : "Stock Transfer"}
                </option>
                <option value="stok_adjusment">
                  {currentLanguage === "id"
                    ? "Stok Adjustment"
                    : "Stock Adjustment"}
                </option>
                <option value="stok_opname">
                  {currentLanguage === "id" ? "Stok Opname" : "Stock Opname"}
                </option>
                <option value="waste">
                  {currentLanguage === "id" ? "Waste / Rusak" : "Waste"}
                </option>
                <option value="production">
                  {currentLanguage === "id" ? "Produksi" : "Production"}
                </option>
                <option value="sales_order">
                  {currentLanguage === "id" ? "Penjualan" : "Sales Order"}
                </option>
              </select>
            </div>
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.stokMovements.filterStartDate}</span>
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.stokMovements.filterEndDate}</span>
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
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
              <span>{t.stokMovements.filterReset}</span>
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
                <span>{t.stokMovements.filterApply}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
