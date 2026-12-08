import React, { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  Pencil,
  ExternalLink,
  Boxes,
  UtensilsCrossed,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { recipeService } from "@/services/recipeService";
import { RecipeDetailSkeleton } from "@/components/recipes/RecipeSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { Recipe } from "@/types/recipe";

interface RecipeDetailPageProps {
  recipeId?: number;
  onNavigate?: (path: string) => void;
}

export const RecipeDetailPage: React.FC<RecipeDetailPageProps> = ({
  recipeId,
  onNavigate,
}) => {
  const { t, currentLanguage } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const effectiveRecipeId = recipeId ?? (id ? Number(id) : undefined);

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

  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!effectiveRecipeId) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setIsServerDown(false);
    setNotFound(false);

    try {
      const res = await recipeService.getById(effectiveRecipeId);
      if (!res.isLive) {
        setIsServerDown(true);
        return;
      }
      if (res.notFound || !res.data) {
        setNotFound(true);
        return;
      }
      setRecipe(res.data);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [effectiveRecipeId]);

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
    return <RecipeDetailSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadDetail} />;
  }

  if (notFound || !recipe) {
    return (
      <div className="max-w-5xl mx-auto space-y-4 py-8">
        <div className="p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium">
          {t.recipes.notFoundDesc}
        </div>
        <button
          type="button"
          onClick={() => handleNavigate("/product/recipes")}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          <span>{t.recipes.btnBack}</span>
        </button>
      </div>
    );
  }

  const productName =
    recipe.Product?.prod_name || `Product #${recipe.product_id}`;
  const outletName =
    recipe.Outlet?.outlet_name || `Outlet #${recipe.outlet_id}`;
  const items = recipe.RecipeItem ?? [];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 animate-in fade-in duration-300">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <button
          type="button"
          onClick={() => handleNavigate("/product/recipes")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.common.products}
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => handleNavigate("/product/recipes")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.recipes.title}
        </button>
        <span>/</span>
        <span className="font-semibold text-foreground">
          {t.recipes.detailTitle}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {productName}
            </h1>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                recipe.is_active
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                  : "bg-muted text-muted-foreground border border-border"
              }`}
            >
              {recipe.is_active
                ? t.recipes.statusActive
                : t.recipes.statusInactive}
            </span>
          </div>
          <p className="text-xs font-mono text-muted-foreground mt-1">
            {t.recipes.detailIdInfo
              .replace("{id}", String(recipe.id_recipe))
              .replace("{version}", recipe.recipe_version || "—")
              .replace("{yield}", `${recipe.yield_qty} ${recipe.yield_unit}`)}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              handleNavigate(`/product/recipes/edit/${recipe.id_recipe}`)
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{t.recipes.editRecipe}</span>
          </button>
          <button
            type="button"
            onClick={() => handleNavigate("/product/recipes")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
            <span>{t.recipes.btnBack}</span>
          </button>
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Parent Info & Yield */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-border/50 pb-2">
            <div className="flex items-center gap-2">
              <UtensilsCrossed className="w-4 h-4 text-primary" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {t.recipes.sectionParentInfo}
              </h2>
            </div>
            <button
              type="button"
              onClick={() =>
                handleNavigate(`/product/products/detail/${recipe.product_id}`)
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              <span>{t.recipes.viewProductDetail}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.recipes.labelProduct}
              </span>
              <span className="font-semibold text-foreground">
                {productName}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.recipes.labelOutlet}
              </span>
              <span className="font-semibold text-foreground">
                {outletName}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.recipes.labelVersion}
              </span>
              <span className="font-mono text-foreground bg-muted/60 px-2 py-0.5 rounded-md border border-border/50 inline-block mt-0.5">
                {recipe.recipe_version}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.recipes.colYield}
              </span>
              <span className="font-bold text-primary">
                {recipe.yield_qty} {recipe.yield_unit}
              </span>
            </div>
          </div>

          <div className="space-y-2 text-xs pt-2 border-t border-border/40">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.recipes.labelCreatedAt}
              </span>
              <span className="font-medium text-foreground">
                {formatDate(recipe.created_at)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.recipes.labelUpdatedAt}
              </span>
              <span className="font-medium text-foreground">
                {formatDate(recipe.updated_at)}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Instructions & Notes */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2">
            {t.recipes.sectionInstructionNotes}
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block mb-1">
                {t.recipes.labelInstruction}
              </span>
              <p className="text-foreground/90 leading-relaxed whitespace-pre-line">
                {recipe.instruction || "—"}
              </p>
            </div>

            <div className="pt-2 border-t border-border/40">
              <span className="text-[11px] text-muted-foreground block mb-1">
                {t.recipes.labelNotes}
              </span>
              <p className="text-foreground/90 leading-relaxed whitespace-pre-line">
                {recipe.notes || "—"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Recipe Items Table */}
      <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border/50 pb-3">
          <div className="flex items-center gap-2">
            <Boxes className="w-4 h-4 text-primary" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t.recipes.sectionItems} ({items.length})
            </h2>
          </div>

          <button
            type="button"
            onClick={() =>
              handleNavigate(
                `/product/recipe-items?recipe_id=${recipe.id_recipe}`,
              )
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer self-start sm:self-auto"
          >
            <span>{t.recipes.manageItemsBtn}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        {items.length === 0 ? (
          <p className="text-xs text-muted-foreground py-3">
            {t.recipes.noRecipeItemsDetail}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border/60 text-muted-foreground">
                  <th className="py-2.5 pr-4 font-semibold">#</th>
                  <th className="py-2.5 pr-4 font-semibold">
                    {t.recipes.labelIngredient}
                  </th>
                  <th className="py-2.5 pr-4 font-semibold">
                    {t.recipes.labelQuantity}
                  </th>
                  <th className="py-2.5 font-semibold">
                    {t.recipes.labelUnit}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {items.map((item, idx) => (
                  <tr key={item.id_recipe_item}>
                    <td className="py-2.5 pr-4 font-mono text-muted-foreground">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-foreground">
                      {item.Ingredient?.ingre_name ||
                        `Ingredient #${item.ingredient_id}`}
                    </td>
                    <td className="py-2.5 pr-4 font-mono font-semibold text-primary">
                      {item.quantity}
                    </td>
                    <td className="py-2.5 text-foreground/80">
                      {item.Unit?.unit_name || `Unit #${item.unit_id}`}{" "}
                      {item.Unit?.short_name ? `(${item.Unit.short_name})` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
