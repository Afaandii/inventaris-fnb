import React, { useState, useEffect, useCallback } from "react";
import { ArrowLeft, Pencil, ExternalLink, ChefHat, Boxes } from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { recipeItemService } from "@/services/recipeItemService";
import { recipeService } from "@/services/recipeService";
import { RecipeItemDetailSkeleton } from "@/components/recipeItems/RecipeItemSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { RecipeItem } from "@/types/recipeItem";
import type { Recipe } from "@/types/recipe";

interface RecipeItemDetailPageProps {
  recipeItemId?: number;
  onNavigate?: (path: string) => void;
}

export const RecipeItemDetailPage: React.FC<RecipeItemDetailPageProps> = ({
  recipeItemId,
  onNavigate,
}) => {
  const { t, currentLanguage } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const effectiveItemId = recipeItemId ?? (id ? Number(id) : undefined);

  const handleNavigate = useCallback(
    (path: string) => {
      if (onNavigate) {
        onNavigate(path);
      } else {
        navigate(path);
      }
    },
    [onNavigate, navigate],
  );

  const [item, setItem] = useState<RecipeItem | null>(null);
  const [parentRecipe, setParentRecipe] = useState<Recipe | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!effectiveItemId) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setIsServerDown(false);
    setNotFound(false);

    try {
      const res = await recipeItemService.getById(effectiveItemId);
      if (!res.isLive) {
        setIsServerDown(true);
        return;
      }
      if (res.notFound || !res.data) {
        setNotFound(true);
        return;
      }

      setItem(res.data);

      // Load full parent recipe so Product & Outlet names are available
      if (res.data.recipe_id) {
        const recRes = await recipeService.getById(res.data.recipe_id);
        if (recRes.isLive && recRes.data) {
          setParentRecipe(recRes.data);
        }
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [effectiveItemId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadDetail();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDetail]);

  const formatDate = (isoString?: string) => {
    if (!isoString) return "—";
    try {
      return new Intl.DateTimeFormat(
        currentLanguage === "id" ? "id-ID" : "en-US",
        {
          dateStyle: "full",
          timeStyle: "medium",
        },
      ).format(new Date(isoString));
    } catch {
      return isoString;
    }
  };

  if (isLoading) {
    return <RecipeItemDetailSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadDetail} />;
  }

  if (notFound || !item) {
    return (
      <div className="max-w-5xl mx-auto space-y-4 py-8">
        <div className="p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium">
          {t.recipeItems.notFoundDesc}
        </div>
        <button
          type="button"
          onClick={() => handleNavigate("/product/recipe-items")}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          <span>{t.recipeItems.btnBack}</span>
        </button>
      </div>
    );
  }

  const ingName =
    item.Ingredient?.ingre_name || `Ingredient #${item.ingredient_id}`;
  const unitName = item.Unit?.unit_name || `Unit #${item.unit_id}`;
  const rec = parentRecipe || item.Recipe;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 animate-in fade-in duration-300">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <button
          type="button"
          onClick={() => handleNavigate("/product/recipe-items")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.common.products}
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => handleNavigate("/product/recipe-items")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.recipeItems.title}
        </button>
        <span>/</span>
        <span className="font-semibold text-foreground">
          {t.recipeItems.detailTitle}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {ingName}
          </h1>
          <p className="text-xs font-mono text-muted-foreground mt-1">
            {t.recipeItems.detailIdInfo
              .replace("{id}", String(item.id_recipe_item))
              .replace("{recipeId}", String(item.recipe_id))}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              handleNavigate(`/product/recipe-items/edit/${item.id_recipe_item}`)
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{t.recipeItems.editItem}</span>
          </button>
          <button
            type="button"
            onClick={() => handleNavigate("/product/recipe-items")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
            <span>{t.recipeItems.btnBack}</span>
          </button>
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Ingredient & Quantity */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 border-b border-border/50 pb-2">
            <Boxes className="w-4 h-4 text-primary" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t.recipeItems.sectionIngredientQty}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.recipeItems.labelIngredient}
              </span>
              <span className="font-semibold text-foreground">{ingName}</span>
              {item.Ingredient?.ingre_code && (
                <span className="block font-mono text-[11px] text-muted-foreground">
                  {item.Ingredient.ingre_code}
                </span>
              )}
            </div>

            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.recipeItems.colQuantity}
              </span>
              <span className="text-lg font-mono font-bold text-primary">
                {item.quantity}{" "}
                <span className="text-xs font-sans font-semibold text-foreground">
                  {item.Unit?.short_name || unitName}
                </span>
              </span>
            </div>
          </div>

          <div className="space-y-2 text-xs pt-2 border-t border-border/40">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.recipeItems.labelCreatedAt}
              </span>
              <span className="font-medium text-foreground">
                {formatDate(item.created_at)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.recipeItems.labelUpdatedAt}
              </span>
              <span className="font-medium text-foreground">
                {formatDate(item.updated_at)}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Parent Recipe */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-border/50 pb-2">
            <div className="flex items-center gap-2">
              <ChefHat className="w-4 h-4 text-primary" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {t.recipeItems.sectionRecipeParent}
              </h2>
            </div>

            <button
              type="button"
              onClick={() =>
                handleNavigate(`/product/recipes/detail/${item.recipe_id}`)
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              <span>{t.recipeItems.viewRecipeDetail}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.recipes.labelProduct}
              </span>
              <span className="font-semibold text-foreground">
                {rec?.Product?.prod_name || `Recipe #${item.recipe_id}`}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.recipes.labelOutlet}
              </span>
              <span className="font-semibold text-foreground">
                {rec?.Outlet?.outlet_name ||
                  (rec?.outlet_id ? `Outlet #${rec.outlet_id}` : "—")}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.recipes.labelVersion}
              </span>
              <span className="font-mono text-foreground">
                {rec?.recipe_version || "—"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.recipes.colYield}
              </span>
              <span className="font-semibold text-foreground">
                {rec ? `${rec.yield_qty} ${rec.yield_unit}` : "—"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
