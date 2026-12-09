import React, { useState, useEffect, useCallback, useMemo } from "react";
import { ArrowLeft, Save, AlertCircle, Info } from "lucide-react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { recipeItemService } from "@/services/recipeItemService";
import { recipeService } from "@/services/recipeService";
import { ingredientService } from "@/services/ingredientService";
import { RecipeItemFormSkeleton } from "@/components/recipeItems/RecipeItemSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { Recipe } from "@/types/recipe";
import type { Ingredient, Unit } from "@/types/ingredient";

interface RecipeItemFormPageProps {
  mode: "create" | "edit";
  recipeItemId?: number;
  onNavigate?: (path: string) => void;
}

export const RecipeItemFormPage: React.FC<RecipeItemFormPageProps> = ({
  mode,
  recipeItemId,
  onNavigate,
}) => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const effectiveItemId = recipeItemId ?? (id ? Number(id) : undefined);
  const prefillRecipeId = Number(searchParams.get("recipe_id") || "0");
  const isEdit = mode === "edit";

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

  const [recipeId, setRecipeId] = useState<number>(
    prefillRecipeId > 0 ? prefillRecipeId : 0,
  );
  const [ingredientId, setIngredientId] = useState<number>(0);
  const [unitId, setUnitId] = useState<number>(0);
  const [quantity, setQuantity] = useState<string>("");

  const [recipesList, setRecipesList] = useState<Recipe[]>([]);
  const [ingredientsList, setIngredientsList] = useState<Ingredient[]>([]);
  const [unitsList, setUnitsList] = useState<Unit[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const loadInitialData = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);
    setNotFound(false);

    try {
      const [recRes, ingRes, unitRes] = await Promise.all([
        recipeService.getAll(),
        ingredientService.getAll(),
        ingredientService.getUnits(),
      ]);

      if (!recRes.isLive && !ingRes.isLive) {
        setIsServerDown(true);
        return;
      }

      setRecipesList(recRes.data);
      setIngredientsList(ingRes.data);
      setUnitsList(unitRes.data);

      if (isEdit && effectiveItemId) {
        const itemRes = await recipeItemService.getById(effectiveItemId);
        if (!itemRes.isLive) {
          setIsServerDown(true);
          return;
        }
        if (itemRes.notFound || !itemRes.data) {
          setNotFound(true);
          return;
        }

        const item = itemRes.data;
        setRecipeId(item.recipe_id);
        setIngredientId(item.ingredient_id);
        setUnitId(item.unit_id);
        setQuantity(String(Number(item.quantity) || ""));
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [isEdit, effectiveItemId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadInitialData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadInitialData]);

  const handleIngredientChange = (newIngId: number) => {
    setIngredientId(newIngId);
    if (errors.ingredient_id) {
      setErrors((prev) => ({ ...prev, ingredient_id: "" }));
    }
    if (unitId === 0) {
      const found = ingredientsList.find((i) => i.id_ingredient === newIngId);
      if (found?.unit_id) {
        setUnitId(found.unit_id);
      }
    }
  };

  const selectedRecipe = useMemo(
    () => recipesList.find((r) => r.id_recipe === recipeId),
    [recipesList, recipeId],
  );
  const selectedIngredient = useMemo(
    () => ingredientsList.find((i) => i.id_ingredient === ingredientId),
    [ingredientsList, ingredientId],
  );
  const selectedUnit = useMemo(
    () => unitsList.find((u) => u.id_unit === unitId),
    [unitsList, unitId],
  );

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!recipeId || recipeId < 1) {
      nextErrors.recipe_id = t.recipeItems.valRecipeRequired;
    }
    if (!ingredientId || ingredientId < 1) {
      nextErrors.ingredient_id = t.recipeItems.valIngredientRequired;
    }
    if (!unitId || unitId < 1) {
      nextErrors.unit_id = t.recipeItems.valUnitRequired;
    }
    const q = parseFloat(quantity);
    if (Number.isNaN(q) || q <= 0) {
      nextErrors.quantity = t.recipeItems.valQtyRequired;
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const backTarget =
    prefillRecipeId > 0
      ? `/product/recipe-items?recipe_id=${prefillRecipeId}`
      : "/product/recipe-items";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      if (isEdit && effectiveItemId) {
        await recipeItemService.update(effectiveItemId, {
          ingredient_id: ingredientId,
          unit_id: unitId,
          quantity: parseFloat(quantity),
        });
      } else {
        await recipeItemService.create({
          recipe_id: recipeId,
          ingredient_id: ingredientId,
          unit_id: unitId,
          quantity: parseFloat(quantity),
        });
      }

      handleNavigate(backTarget);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : t.recipeItems.toastError,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <RecipeItemFormSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadInitialData} />;
  }

  if (notFound) {
    return (
      <div className="max-w-4xl mx-auto space-y-4 py-8">
        <div className="p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium">
          {t.recipeItems.notFoundDesc}
        </div>
        <button
          type="button"
          onClick={() => handleNavigate(backTarget)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          <span>{t.recipeItems.btnBack}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16 animate-in fade-in duration-300">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <button
          type="button"
          onClick={() => handleNavigate(backTarget)}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.common.products}
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => handleNavigate(backTarget)}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.recipeItems.title}
        </button>
        <span>/</span>
        <span className="font-semibold text-foreground">
          {isEdit
            ? t.recipeItems.formEditTitle
            : t.recipeItems.formCreateTitle}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isEdit
              ? t.recipeItems.formEditTitle
              : t.recipeItems.formCreateTitle}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {isEdit
              ? t.recipeItems.formEditSubtitle
              : t.recipeItems.formCreateSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleNavigate(backTarget)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all self-start sm:self-auto cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          <span>{t.recipeItems.btnBack}</span>
        </button>
      </div>

      {serverError && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Parent Recipe */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2.5">
            {t.recipeItems.sectionRecipeParent}
          </h2>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {t.recipeItems.labelRecipe}{" "}
              <span className="text-destructive">*</span>
            </label>
            <select
              value={recipeId}
              disabled={isEdit}
              onChange={(e) => {
                setRecipeId(Number(e.target.value));
                if (errors.recipe_id) {
                  setErrors((prev) => ({ ...prev, recipe_id: "" }));
                }
              }}
              className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <option value={0}>{t.recipeItems.placeholderRecipe}</option>
              {recipesList.map((r) => (
                <option key={r.id_recipe} value={r.id_recipe}>
                  {r.Product?.prod_name || `Product #${r.product_id}`} —{" "}
                  {r.recipe_version} (
                  {r.Outlet?.outlet_name || `Outlet #${r.outlet_id}`}) [Yield:{" "}
                  {r.yield_qty} {r.yield_unit}]
                </option>
              ))}
            </select>
            {isEdit && (
              <p className="text-[11px] text-muted-foreground">
                {t.recipeItems.editRecipeLockedHint}
              </p>
            )}
            {errors.recipe_id && (
              <p className="text-[11px] text-destructive font-medium">
                {errors.recipe_id}
              </p>
            )}
          </div>
        </div>

        {/* Section 2: Ingredient & Quantity */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-5 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2.5">
            {t.recipeItems.sectionIngredientQty}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.recipeItems.labelIngredient}{" "}
                <span className="text-destructive">*</span>
              </label>
              <select
                value={ingredientId}
                onChange={(e) => handleIngredientChange(Number(e.target.value))}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value={0}>
                  {t.recipeItems.placeholderIngredient}
                </option>
                {ingredientsList.map((ing) => (
                  <option key={ing.id_ingredient} value={ing.id_ingredient}>
                    {ing.ingre_name} ({ing.ingre_code})
                  </option>
                ))}
              </select>
              {errors.ingredient_id && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.ingredient_id}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.recipeItems.labelUnit}{" "}
                <span className="text-destructive">*</span>
              </label>
              <select
                value={unitId}
                onChange={(e) => {
                  setUnitId(Number(e.target.value));
                  if (errors.unit_id) {
                    setErrors((prev) => ({ ...prev, unit_id: "" }));
                  }
                }}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value={0}>{t.recipeItems.placeholderUnit}</option>
                {unitsList.map((u) => (
                  <option key={u.id_unit} value={u.id_unit}>
                    {u.unit_name} ({u.short_name || u.unit_code})
                  </option>
                ))}
              </select>
              {errors.unit_id && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.unit_id}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.recipeItems.labelQuantity}{" "}
                <span className="text-destructive">*</span>
              </label>
              <input
                type="number"
                min="0.001"
                step="any"
                value={quantity}
                onChange={(e) => {
                  setQuantity(e.target.value);
                  if (errors.quantity) {
                    setErrors((prev) => ({ ...prev, quantity: "" }));
                  }
                }}
                placeholder="0"
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs font-mono text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              />
              {errors.quantity && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.quantity}
                </p>
              )}
            </div>
          </div>

          {selectedRecipe && selectedIngredient && selectedUnit && quantity && (
            <div className="p-3.5 rounded-xl border border-primary/25 bg-primary/5 text-xs flex items-start gap-2.5">
              <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-foreground block">
                  {t.recipeItems.formulaPreviewLabel}
                </span>
                <span className="text-muted-foreground">
                  {t.recipeItems.formulaPreviewText
                    .replace(
                      "{yield}",
                      `${selectedRecipe.yield_qty} ${selectedRecipe.yield_unit}`,
                    )
                    .replace("{qty}", quantity)
                    .replace(
                      "{unit}",
                      selectedUnit.short_name || selectedUnit.unit_name,
                    )
                    .replace("{ingredient}", selectedIngredient.ingre_name)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Form Footer */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => handleNavigate(backTarget)}
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl border border-border/80 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer disabled:opacity-50"
          >
            {t.recipeItems.btnCancel}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {isSubmitting
                ? t.recipeItems.btnSaving
                : isEdit
                  ? t.recipeItems.btnSaveEdit
                  : t.recipeItems.btnSaveCreate}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
