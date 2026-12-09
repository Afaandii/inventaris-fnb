import React, { useState } from "react";
import {
  X,
  Filter,
  RotateCcw,
  Check,
  Calendar,
  ChefHat,
  Boxes,
  Scale,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { Recipe } from "@/types/recipe";
import type { Ingredient, Unit } from "@/types/ingredient";
import type { RecipeItemFilterCriteria } from "@/types/recipeItem";

interface RecipeItemFilterModalProps {
  isOpen: boolean;
  criteria: RecipeItemFilterCriteria;
  recipes: Recipe[];
  ingredients: Ingredient[];
  units: Unit[];
  onClose: () => void;
  onApply: (criteria: RecipeItemFilterCriteria) => void;
  onReset: () => void;
}

export const RecipeItemFilterModal: React.FC<RecipeItemFilterModalProps> = ({
  isOpen,
  criteria,
  recipes,
  ingredients,
  units,
  onClose,
  onApply,
  onReset,
}) => {
  if (!isOpen) return null;

  return (
    <RecipeItemFilterModalContent
      criteria={criteria}
      recipes={recipes}
      ingredients={ingredients}
      units={units}
      onClose={onClose}
      onApply={onApply}
      onReset={onReset}
    />
  );
};

const RecipeItemFilterModalContent: React.FC<
  Omit<RecipeItemFilterModalProps, "isOpen">
> = ({
  criteria,
  recipes,
  ingredients,
  units,
  onClose,
  onApply,
  onReset,
}) => {
  const { t } = useTranslation();

  const [dateFrom, setDateFrom] = useState(criteria.dateFrom || "");
  const [dateTo, setDateTo] = useState(criteria.dateTo || "");
  const [recipeId, setRecipeId] = useState<number | "all">(
    criteria.recipeId ?? "all",
  );
  const [ingredientId, setIngredientId] = useState<number | "all">(
    criteria.ingredientId ?? "all",
  );
  const [unitId, setUnitId] = useState<number | "all">(
    criteria.unitId ?? "all",
  );

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    onApply({
      dateFrom,
      dateTo,
      recipeId,
      ingredientId,
      unitId,
    });
    onClose();
  };

  const handleReset = () => {
    setDateFrom("");
    setDateTo("");
    setRecipeId("all");
    setIngredientId("all");
    setUnitId("all");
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
                {t.recipeItems.filterTitle}
              </h3>
              <p className="text-[11px] text-muted-foreground">
                {t.recipeItems.filterSubtitle}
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
              <span>{t.recipeItems.filterDateRange}</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[11px] text-muted-foreground block mb-1">
                  {t.recipeItems.filterDateFrom}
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
                  {t.recipeItems.filterDateTo}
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

          {/* Parent Recipe */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <ChefHat className="w-3.5 h-3.5 text-muted-foreground" />
              <span>{t.recipeItems.filterRecipe}</span>
            </label>
            <select
              value={recipeId}
              onChange={(e) =>
                setRecipeId(
                  e.target.value === "all" ? "all" : Number(e.target.value),
                )
              }
              className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">{t.recipeItems.filterAllRecipes}</option>
              {recipes.map((r) => (
                <option key={r.id_recipe} value={r.id_recipe}>
                  {r.Product?.prod_name || `Product #${r.product_id}`} —{" "}
                  {r.recipe_version} (
                  {r.Outlet?.outlet_name || `Outlet #${r.outlet_id}`})
                </option>
              ))}
            </select>
          </div>

          {/* Ingredient & Unit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Boxes className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.recipeItems.filterIngredient}</span>
              </label>
              <select
                value={ingredientId}
                onChange={(e) =>
                  setIngredientId(
                    e.target.value === "all" ? "all" : Number(e.target.value),
                  )
                }
                className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">
                  {t.recipeItems.filterAllIngredients}
                </option>
                {ingredients.map((ing) => (
                  <option key={ing.id_ingredient} value={ing.id_ingredient}>
                    {ing.ingre_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.recipeItems.filterUnit}</span>
              </label>
              <select
                value={unitId}
                onChange={(e) =>
                  setUnitId(
                    e.target.value === "all" ? "all" : Number(e.target.value),
                  )
                }
                className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">{t.recipeItems.filterAllUnits}</option>
                {units.map((u) => (
                  <option key={u.id_unit} value={u.id_unit}>
                    {u.unit_name} ({u.short_name || u.unit_code})
                  </option>
                ))}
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
              <span>{t.recipeItems.filterReset}</span>
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{t.recipeItems.filterApply}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
