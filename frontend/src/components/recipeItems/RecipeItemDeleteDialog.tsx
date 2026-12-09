import React from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { RecipeItem } from "@/types/recipeItem";
import type { Recipe } from "@/types/recipe";

interface RecipeItemDeleteDialogProps {
  isOpen: boolean;
  item: RecipeItem | null;
  recipe?: Recipe | null;
  onClose: () => void;
  onConfirm: (item: RecipeItem) => void;
  isDeleting?: boolean;
}

export const RecipeItemDeleteDialog: React.FC<RecipeItemDeleteDialogProps> = ({
  isOpen,
  item,
  recipe,
  onClose,
  onConfirm,
  isDeleting = false,
}) => {
  const { t } = useTranslation();

  if (!isOpen || !item) return null;

  const ingName =
    item.Ingredient?.ingre_name || `Ingredient #${item.ingredient_id}`;
  const unitName =
    item.Unit?.short_name || item.Unit?.unit_name || `Unit #${item.unit_id}`;
  const recipeLabel = recipe
    ? `${recipe.Product?.prod_name || `Product #${recipe.product_id}`} (${recipe.recipe_version})`
    : `Recipe #${item.recipe_id}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      <div className="relative w-full max-w-md rounded-2xl border border-border/80 bg-popover text-popover-foreground p-6 shadow-2xl animate-in zoom-in-95 fade-in duration-200">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-destructive/10 text-destructive border border-destructive/20 shadow-xs">
            <AlertTriangle className="h-6 w-6" />
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold text-foreground">
              {t.recipeItems.deleteTitle}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              {t.recipeItems.deleteDesc}{" "}
              <span className="font-semibold text-foreground">{ingName}</span>?
            </p>

            <div className="mt-3 rounded-xl border border-border/70 bg-muted/40 p-3">
              <div className="text-xs font-semibold text-foreground truncate">
                {ingName} — {item.quantity} {unitName}
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground truncate">
                {recipeLabel}
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-amber-700 dark:text-amber-300 leading-relaxed">
              {t.recipeItems.deleteImpactWarning}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 rounded-xl border border-border/80 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all disabled:opacity-50 cursor-pointer"
          >
            {t.recipeItems.deleteCancel}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(item)}
            disabled={isDeleting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>
              {isDeleting
                ? t.recipeItems.btnSaving
                : t.recipeItems.deleteConfirm}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
