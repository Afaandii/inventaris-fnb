import React from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { Recipe } from "@/types/recipe";

interface RecipeDeleteDialogProps {
  isOpen: boolean;
  recipe: Recipe | null;
  onClose: () => void;
  onConfirm: (recipe: Recipe) => void;
  isDeleting?: boolean;
}

export const RecipeDeleteDialog: React.FC<RecipeDeleteDialogProps> = ({
  isOpen,
  recipe,
  onClose,
  onConfirm,
  isDeleting = false,
}) => {
  const { t } = useTranslation();

  if (!isOpen || !recipe) return null;

  const productName =
    recipe.Product?.prod_name || `Product #${recipe.product_id}`;
  const outletName =
    recipe.Outlet?.outlet_name || `Outlet #${recipe.outlet_id}`;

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
              {t.recipes.deleteTitle}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              {t.recipes.deleteDesc}{" "}
              <span className="font-semibold text-foreground">
                {productName}
              </span>
              ?
            </p>

            <div className="mt-3 rounded-xl border border-border/70 bg-muted/40 p-3">
              <div className="text-xs font-semibold text-foreground truncate">
                {productName} ({recipe.recipe_version || `ID #${recipe.id_recipe}`})
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                <span>{outletName}</span>
                <span>•</span>
                <span>
                  Yield: {recipe.yield_qty} {recipe.yield_unit}
                </span>
                <span>•</span>
                <span>
                  {recipe.RecipeItem?.length ?? 0} {t.recipes.itemsLabel}
                </span>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-amber-700 dark:text-amber-300 leading-relaxed">
              {t.recipes.deleteCascadeWarning}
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
            {t.recipes.deleteCancel}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(recipe)}
            disabled={isDeleting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>
              {isDeleting ? t.recipes.btnSaving : t.recipes.deleteConfirm}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
