import React, { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  Save,
  AlertCircle,
  Plus,
  Trash2,
  Info,
} from "lucide-react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { recipeService } from "@/services/recipeService";
import { productService } from "@/services/productService";
import { outletService } from "@/services/outletService";
import { ingredientService } from "@/services/ingredientService";
import { RecipeFormSkeleton } from "@/components/recipes/RecipeSkeleton";
import { Server502 } from "@/components/common/Server502";
import type {
  CreateRecipeItemInput,
  RecipeFormData,
  RecipeItemDetail,
} from "@/types/recipe";
import type { Product } from "@/types/product";
import type { Outlet } from "@/types/outlet";
import type { Ingredient, Unit } from "@/types/ingredient";

interface RecipeFormPageProps {
  mode: "create" | "edit";
  recipeId?: number;
  onNavigate?: (path: string) => void;
}

interface DraftRecipeItemRow {
  key: string;
  ingredient_id: number;
  unit_id: number;
  quantity: string;
}

export const RecipeFormPage: React.FC<RecipeFormPageProps> = ({
  mode,
  recipeId,
  onNavigate,
}) => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const effectiveRecipeId = recipeId ?? (id ? Number(id) : undefined);
  const prefillProductId = Number(searchParams.get("product_id") || "0");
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

  // Header states
  const [productId, setProductId] = useState<number>(
    prefillProductId > 0 ? prefillProductId : 0,
  );
  const [outletId, setOutletId] = useState<number>(0);
  const [recipeVersion, setRecipeVersion] = useState("v1.0");
  const [yieldQty, setYieldQty] = useState("1");
  const [yieldUnit, setYieldUnit] = useState("Portion");
  const [instruction, setInstruction] = useState("");
  const [notes, setNotes] = useState("");
  const [isActive, setIsActive] = useState(true);

  // Items state: draft rows for Create, read-only existing items for Edit
  const [draftItems, setDraftItems] = useState<DraftRecipeItemRow[]>([]);
  const [existingItems, setExistingItems] = useState<RecipeItemDetail[]>([]);

  // Master reference lists
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [outletsList, setOutletsList] = useState<Outlet[]>([]);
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
      const [prodRes, outRes, ingRes, unitRes] = await Promise.all([
        productService.getAll(),
        outletService.getAll(),
        isEdit
          ? Promise.resolve({ data: [] as Ingredient[], isLive: true })
          : ingredientService.getAll(),
        isEdit
          ? Promise.resolve({ data: [] as Unit[], isLive: true })
          : ingredientService.getUnits(),
      ]);

      if (!prodRes.isLive && !outRes.isLive) {
        setIsServerDown(true);
        return;
      }

      const sortedProducts = [...prodRes.data].sort((a, b) => {
        if (a.is_active === b.is_active) return 0;
        return a.is_active ? -1 : 1;
      });
      setProductsList(sortedProducts);
      setOutletsList(outRes.data);
      setIngredientsList(ingRes.data);
      setUnitsList(unitRes.data);

      if (isEdit && effectiveRecipeId) {
        const recRes = await recipeService.getById(effectiveRecipeId);
        if (!recRes.isLive) {
          setIsServerDown(true);
          return;
        }
        if (recRes.notFound || !recRes.data) {
          setNotFound(true);
          return;
        }

        const r = recRes.data;
        setProductId(r.product_id);
        setOutletId(r.outlet_id);
        setRecipeVersion(r.recipe_version || "v1.0");
        setYieldQty(String(Number(r.yield_qty) || 1));
        setYieldUnit(r.yield_unit || "");
        setInstruction(r.instruction || "");
        setNotes(r.notes || "");
        setIsActive(Boolean(r.is_active));
        setExistingItems(r.RecipeItem ?? []);
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [isEdit, effectiveRecipeId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadInitialData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadInitialData]);

  const handleAddItemRow = () => {
    setDraftItems((prev) => [
      ...prev,
      {
        key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ingredient_id: 0,
        unit_id: 0,
        quantity: "",
      },
    ]);
  };

  const handleRemoveItemRow = (key: string) => {
    setDraftItems((prev) => prev.filter((row) => row.key !== key));
  };

  const handleItemIngredientChange = (key: string, ingredientId: number) => {
    const found = ingredientsList.find((i) => i.id_ingredient === ingredientId);
    setDraftItems((prev) =>
      prev.map((row) =>
        row.key === key
          ? {
              ...row,
              ingredient_id: ingredientId,
              unit_id:
                row.unit_id > 0 ? row.unit_id : (found?.unit_id ?? 0),
            }
          : row,
      ),
    );
    if (errors.items) {
      setErrors((prev) => ({ ...prev, items: "" }));
    }
  };

  const handleItemFieldChange = (
    key: string,
    field: "unit_id" | "quantity",
    value: number | string,
  ) => {
    setDraftItems((prev) =>
      prev.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    );
    if (errors.items) {
      setErrors((prev) => ({ ...prev, items: "" }));
    }
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!productId || productId < 1) {
      nextErrors.product_id = t.recipes.valProductRequired;
    }
    if (!outletId || outletId < 1) {
      nextErrors.outlet_id = t.recipes.valOutletRequired;
    }
    if (!recipeVersion.trim()) {
      nextErrors.recipe_version = t.recipes.valVersionRequired;
    }
    const yQty = parseFloat(yieldQty);
    if (Number.isNaN(yQty) || yQty <= 0) {
      nextErrors.yield_qty = t.recipes.valYieldQtyRequired;
    }
    if (!yieldUnit.trim()) {
      nextErrors.yield_unit = t.recipes.valYieldUnitRequired;
    }

    if (!isEdit && draftItems.length > 0) {
      const hasInvalid = draftItems.some((row) => {
        const q = parseFloat(row.quantity);
        return (
          row.ingredient_id < 1 ||
          row.unit_id < 1 ||
          Number.isNaN(q) ||
          q <= 0
        );
      });
      if (hasInvalid) {
        nextErrors.items = t.recipes.valItemInvalid;
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const headerPayload: RecipeFormData = {
        product_id: productId,
        outlet_id: outletId,
        yield_qty: parseFloat(yieldQty),
        yield_unit: yieldUnit.trim(),
        instruction: instruction.trim(),
        recipe_version: recipeVersion.trim(),
        notes: notes.trim(),
        is_active: isActive,
      };

      if (isEdit && effectiveRecipeId) {
        await recipeService.update(effectiveRecipeId, headerPayload);
      } else {
        const items: CreateRecipeItemInput[] = draftItems.map((row) => ({
          ingredient_id: row.ingredient_id,
          unit_id: row.unit_id,
          quantity: parseFloat(row.quantity),
        }));
        await recipeService.create({ ...headerPayload, items });
      }

      handleNavigate("/product/recipes");
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : t.recipes.toastError,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <RecipeFormSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadInitialData} />;
  }

  if (notFound) {
    return (
      <div className="max-w-4xl mx-auto space-y-4 py-8">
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

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16 animate-in fade-in duration-300">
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
          {isEdit ? t.recipes.formEditTitle : t.recipes.formCreateTitle}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isEdit ? t.recipes.formEditTitle : t.recipes.formCreateTitle}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {isEdit ? t.recipes.formEditSubtitle : t.recipes.formCreateSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleNavigate("/product/recipes")}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all self-start sm:self-auto cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          <span>{t.recipes.btnBack}</span>
        </button>
      </div>

      {serverError && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Header Info */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-5 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2.5">
            {t.recipes.sectionHeaderInfo}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Product */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.recipes.labelProduct}{" "}
                <span className="text-destructive">*</span>
              </label>
              <select
                value={productId}
                onChange={(e) => {
                  setProductId(Number(e.target.value));
                  if (errors.product_id) {
                    setErrors((prev) => ({ ...prev, product_id: "" }));
                  }
                }}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value={0}>{t.recipes.placeholderProduct}</option>
                {productsList.map((prod) => (
                  <option key={prod.id_product} value={prod.id_product}>
                    {prod.prod_name} ({prod.prod_code} • {prod.prod_type})
                    {!prod.is_active ? " [Nonaktif]" : ""}
                  </option>
                ))}
              </select>
              {errors.product_id && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.product_id}
                </p>
              )}
            </div>

            {/* Outlet */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.recipes.labelOutlet}{" "}
                <span className="text-destructive">*</span>
              </label>
              <select
                value={outletId}
                onChange={(e) => {
                  setOutletId(Number(e.target.value));
                  if (errors.outlet_id) {
                    setErrors((prev) => ({ ...prev, outlet_id: "" }));
                  }
                }}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value={0}>{t.recipes.placeholderOutlet}</option>
                {outletsList.map((o) => (
                  <option key={o.id_outlet} value={o.id_outlet}>
                    {o.outlet_name} ({o.outlet_code})
                  </option>
                ))}
              </select>
              {errors.outlet_id && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.outlet_id}
                </p>
              )}
            </div>

            {/* Recipe Version */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.recipes.labelVersion}{" "}
                <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                value={recipeVersion}
                onChange={(e) => {
                  setRecipeVersion(e.target.value);
                  if (errors.recipe_version) {
                    setErrors((prev) => ({ ...prev, recipe_version: "" }));
                  }
                }}
                placeholder={t.recipes.placeholderVersion}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs font-mono text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              />
              {errors.recipe_version && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.recipe_version}
                </p>
              )}
            </div>

            {/* Yield Qty & Unit */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.recipes.labelYieldQty}{" "}
                  <span className="text-destructive">*</span>
                </label>
                <input
                  type="number"
                  min="0.001"
                  step="any"
                  value={yieldQty}
                  onChange={(e) => {
                    setYieldQty(e.target.value);
                    if (errors.yield_qty) {
                      setErrors((prev) => ({ ...prev, yield_qty: "" }));
                    }
                  }}
                  placeholder="1"
                  className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs font-mono text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
                />
                {errors.yield_qty && (
                  <p className="text-[11px] text-destructive font-medium">
                    {errors.yield_qty}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.recipes.labelYieldUnit}{" "}
                  <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  value={yieldUnit}
                  onChange={(e) => {
                    setYieldUnit(e.target.value);
                    if (errors.yield_unit) {
                      setErrors((prev) => ({ ...prev, yield_unit: "" }));
                    }
                  }}
                  placeholder={t.recipes.placeholderYieldUnit}
                  className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
                />
                {errors.yield_unit && (
                  <p className="text-[11px] text-destructive font-medium">
                    {errors.yield_unit}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Instruction & Notes */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2.5">
            {t.recipes.sectionInstructionNotes}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.recipes.labelInstruction}
              </label>
              <textarea
                rows={4}
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder={t.recipes.placeholderInstruction}
                className="w-full p-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30 resize-y"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.recipes.labelNotes}
              </label>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.recipes.placeholderNotes}
                className="w-full p-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30 resize-y"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Recipe Items */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border/50 pb-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t.recipes.sectionItems}
            </h2>

            {!isEdit && (
              <button
                type="button"
                onClick={handleAddItemRow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-primary/30 bg-primary/10 text-primary hover:bg-primary/15 text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.recipes.addItemRow}</span>
              </button>
            )}
          </div>

          {isEdit ? (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3.5 rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300 text-xs">
                <div className="flex items-start gap-2.5">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{t.recipes.editItemsNotice}</span>
                </div>
                {effectiveRecipeId && (
                  <button
                    type="button"
                    onClick={() =>
                      handleNavigate(
                        `/product/recipe-items?recipe_id=${effectiveRecipeId}`,
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 text-xs font-semibold shrink-0 self-start sm:self-auto cursor-pointer transition-colors"
                  >
                    {t.recipes.manageItemsBtn}
                  </button>
                )}
              </div>

              {existingItems.length > 0 && (
                <div className="divide-y divide-border/50 rounded-xl border border-border/60 bg-muted/20">
                  {existingItems.map((item) => (
                    <div
                      key={item.id_recipe_item}
                      className="px-4 py-2.5 flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-foreground">
                        {item.Ingredient?.ingre_name ||
                          `Ingredient #${item.ingredient_id}`}
                      </span>
                      <span className="font-mono text-muted-foreground">
                        {item.quantity}{" "}
                        {item.Unit?.short_name ||
                          item.Unit?.unit_name ||
                          `Unit #${item.unit_id}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {errors.items && (
                <p className="text-xs text-destructive font-medium">
                  {errors.items}
                </p>
              )}

              {draftItems.length === 0 ? (
                <p className="text-xs text-muted-foreground py-2">
                  {t.recipes.noItemRows}
                </p>
              ) : (
                <div className="space-y-3">
                  {draftItems.map((row) => (
                    <div
                      key={row.key}
                      className="p-3.5 rounded-xl border border-border/70 bg-muted/20 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                    >
                      <div className="sm:col-span-5 space-y-1">
                        <label className="text-[11px] font-semibold text-muted-foreground">
                          {t.recipes.labelIngredient}
                        </label>
                        <select
                          value={row.ingredient_id}
                          onChange={(e) =>
                            handleItemIngredientChange(
                              row.key,
                              Number(e.target.value),
                            )
                          }
                          className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground"
                        >
                          <option value={0}>
                            {t.recipes.placeholderIngredient}
                          </option>
                          {ingredientsList.map((ing) => (
                            <option
                              key={ing.id_ingredient}
                              value={ing.id_ingredient}
                            >
                              {ing.ingre_name} ({ing.ingre_code})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-3 space-y-1">
                        <label className="text-[11px] font-semibold text-muted-foreground">
                          {t.recipes.labelUnit}
                        </label>
                        <select
                          value={row.unit_id}
                          onChange={(e) =>
                            handleItemFieldChange(
                              row.key,
                              "unit_id",
                              Number(e.target.value),
                            )
                          }
                          className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground"
                        >
                          <option value={0}>{t.recipes.placeholderUnit}</option>
                          {unitsList.map((u) => (
                            <option key={u.id_unit} value={u.id_unit}>
                              {u.unit_name} ({u.short_name || u.unit_code})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-3 space-y-1">
                        <label className="text-[11px] font-semibold text-muted-foreground">
                          {t.recipes.labelQuantity}
                        </label>
                        <input
                          type="number"
                          min="0.001"
                          step="any"
                          value={row.quantity}
                          onChange={(e) =>
                            handleItemFieldChange(
                              row.key,
                              "quantity",
                              e.target.value,
                            )
                          }
                          placeholder="0"
                          className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs font-mono text-foreground"
                        />
                      </div>

                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleRemoveItemRow(row.key)}
                          className="p-2 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors cursor-pointer"
                          title="Hapus baris"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Section 4: Status */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2.5">
            {t.recipes.sectionStatus}
          </h2>

          <label className="flex items-start gap-3 p-3.5 rounded-xl border border-border/70 bg-background/60 cursor-pointer hover:bg-muted/40 transition-colors">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
            />
            <div className="space-y-0.5">
              <span className="text-xs font-semibold text-foreground block">
                {t.recipes.labelIsActive}
              </span>
              <span className="text-[11px] text-muted-foreground block">
                {t.recipes.descIsActive}
              </span>
            </div>
          </label>
        </div>

        {/* Form Footer */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => handleNavigate("/product/recipes")}
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl border border-border/80 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer disabled:opacity-50"
          >
            {t.recipes.btnCancel}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {isSubmitting
                ? t.recipes.btnSaving
                : isEdit
                  ? t.recipes.btnSaveEdit
                  : t.recipes.btnSaveCreate}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
