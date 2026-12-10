import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  ArrowLeft,
  Save,
  AlertCircle,
  AlertTriangle,
  ChefHat,
  ExternalLink,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { productionService } from "@/services/productionService";
import { productService } from "@/services/productService";
import { recipeService } from "@/services/recipeService";
import { outletService } from "@/services/outletService";
import { wirehouseService } from "@/services/wirehouseService";
import { ingredientService } from "@/services/ingredientService";
import { userService } from "@/services/userService";
import { ProductionFormSkeleton } from "@/components/productions/ProductionSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { Product } from "@/types/product";
import type { Recipe } from "@/types/recipe";
import type { Outlet } from "@/types/outlet";
import type { Wirehouse } from "@/types/wirehouse";
import type { Unit } from "@/types/ingredient";
import type { User } from "@/types/user";

interface ProductionFormPageProps {
  onNavigate?: (path: string) => void;
}

const getDefaultLocalDatetime = () => {
  const now = new Date();
  const tzOffsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - tzOffsetMs).toISOString().slice(0, 16);
};

export const ProductionFormPage: React.FC<ProductionFormPageProps> = ({
  onNavigate,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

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

  // Form states
  const [productId, setProductId] = useState<number>(0);
  const [outletId, setOutletId] = useState<number>(0);
  const [warehouseId, setWarehouseId] = useState<number>(0);
  const [unitId, setUnitId] = useState<number>(0);
  const [createdBy, setCreatedBy] = useState<number>(0);
  const [qty, setQty] = useState<string>("");
  const [productionDate, setProductionDate] = useState<string>(
    getDefaultLocalDatetime,
  );
  const [notes, setNotes] = useState<string>("");

  // Master reference lists
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [activeRecipesList, setActiveRecipesList] = useState<Recipe[]>([]);
  const [outletsList, setOutletsList] = useState<Outlet[]>([]);
  const [warehousesList, setWarehousesList] = useState<Wirehouse[]>([]);
  const [unitsList, setUnitsList] = useState<Unit[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const loadMasterOptions = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);
    try {
      const [prodRes, recRes, outRes, whRes, unitRes, userRes] =
        await Promise.all([
          productService.getAll(),
          recipeService.getAll({ is_active: true }),
          outletService.getAll(),
          wirehouseService.getAll(),
          ingredientService.getUnits(),
          userService.getAll(),
        ]);

      if (!prodRes.isLive && !outRes.isLive && !whRes.isLive) {
        setIsServerDown(true);
        return;
      }

      setProductsList(prodRes.data);
      if (recRes.isLive) setActiveRecipesList(recRes.data);
      setOutletsList(outRes.data);
      setWarehousesList(whRes.data);
      setUnitsList(unitRes.data);
      setUsersList(userRes.data);

      const firstActiveUser =
        userRes.data.find((u) => u.is_active) ?? userRes.data[0];
      if (firstActiveUser) {
        setCreatedBy(firstActiveUser.id_user);
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadMasterOptions();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadMasterOptions]);

  const activeRecipeByProduct = useMemo(() => {
    const map = new Map<number, Recipe>();
    activeRecipesList.forEach((r) => {
      if (!map.has(r.product_id)) {
        map.set(r.product_id, r);
      }
    });
    return map;
  }, [activeRecipesList]);

  const selectedProductActiveRecipe =
    productId > 0 ? activeRecipeByProduct.get(productId) : undefined;

  const sortedProducts = useMemo(() => {
    return [...productsList].sort((a, b) => {
      const aHas = activeRecipeByProduct.has(a.id_product) ? 0 : 1;
      const bHas = activeRecipeByProduct.has(b.id_product) ? 0 : 1;
      return aHas - bHas;
    });
  }, [productsList, activeRecipeByProduct]);

  const handleProductChange = (newProdId: number) => {
    setProductId(newProdId);
    if (errors.product_id) {
      setErrors((prev) => ({ ...prev, product_id: "" }));
    }
    const recipe = activeRecipeByProduct.get(newProdId);
    if (recipe && outletId === 0) {
      setOutletId(recipe.outlet_id);
    }
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!productId || productId < 1) {
      nextErrors.product_id = t.productions.valProductRequired;
    }
    if (!outletId || outletId < 1) {
      nextErrors.outlet_id = t.productions.valOutletRequired;
    }
    if (!warehouseId || warehouseId < 1) {
      nextErrors.warehouse_id = t.productions.valWarehouseRequired;
    }
    if (!unitId || unitId < 1) {
      nextErrors.unit_id = t.productions.valUnitRequired;
    }
    if (!createdBy || createdBy < 1) {
      nextErrors.created_by = t.productions.valUserRequired;
    }
    const q = parseFloat(qty);
    if (Number.isNaN(q) || q <= 0) {
      nextErrors.qty = t.productions.valQtyRequired;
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
      const created = await productionService.create({
        outlet_id: outletId,
        warehouse_id: warehouseId,
        unit_id: unitId,
        created_by: createdBy,
        product_id: productId,
        qty: parseFloat(qty),
        production_date: productionDate || undefined,
        notes: notes.trim(),
      });

      if (created?.id_production) {
        handleNavigate(
          `/production/productions/detail/${created.id_production}`,
        );
      } else {
        handleNavigate("/production/productions");
      }
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : t.productions.toastError,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <ProductionFormSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadMasterOptions} />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16 animate-in fade-in duration-300">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <button
          type="button"
          onClick={() => handleNavigate("/production/productions")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.common.production}
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => handleNavigate("/production/productions")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.productions.title}
        </button>
        <span>/</span>
        <span className="font-semibold text-foreground">
          {t.productions.formCreateTitle}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.productions.formCreateTitle}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {t.productions.formCreateSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleNavigate("/production/productions")}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all self-start sm:self-auto cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          <span>{t.productions.btnBack}</span>
        </button>
      </div>

      {serverError && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Product & Active Recipe */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2.5">
            {t.productions.sectionProductRecipe}
          </h2>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {t.productions.labelProduct}{" "}
              <span className="text-destructive">*</span>
            </label>
            <select
              value={productId}
              onChange={(e) => handleProductChange(Number(e.target.value))}
              className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
            >
              <option value={0}>{t.productions.placeholderProduct}</option>
              {sortedProducts.map((prod) => {
                const hasRecipe = activeRecipeByProduct.has(prod.id_product);
                return (
                  <option key={prod.id_product} value={prod.id_product}>
                    {prod.prod_name} ({prod.prod_code}) —{" "}
                    {hasRecipe
                      ? t.productions.hasActiveRecipeBadge
                      : t.productions.noActiveRecipeBadge}
                  </option>
                );
              })}
            </select>
            {errors.product_id && (
              <p className="text-[11px] text-destructive font-medium">
                {errors.product_id}
              </p>
            )}
          </div>

          {productId > 0 && !selectedProductActiveRecipe && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{t.productions.noActiveRecipeWarning}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleNavigate(
                    `/product/recipes/create?product_id=${productId}`,
                  )
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 text-white hover:bg-amber-700 text-xs font-semibold shrink-0 self-start sm:self-auto cursor-pointer"
              >
                <span>{t.productions.createRecipeShortcut}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {selectedProductActiveRecipe && (
            <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
                  <ChefHat className="w-4 h-4" />
                  <span>{t.productions.activeRecipeSummaryTitle}</span>
                </div>
                <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                  {selectedProductActiveRecipe.recipe_version} • Yield:{" "}
                  {selectedProductActiveRecipe.yield_qty}{" "}
                  {selectedProductActiveRecipe.yield_unit}
                </span>
              </div>
              {selectedProductActiveRecipe.RecipeItem &&
                selectedProductActiveRecipe.RecipeItem.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedProductActiveRecipe.RecipeItem.map((ri) => (
                      <span
                        key={ri.id_recipe_item}
                        className="px-2 py-0.5 rounded-md bg-background/80 border border-border/60 text-[11px] text-foreground"
                      >
                        {ri.Ingredient?.ingre_name ||
                          `Ingredient #${ri.ingredient_id}`}
                        : {ri.quantity}{" "}
                        {ri.Unit?.short_name || ri.Unit?.unit_name || ""}
                      </span>
                    ))}
                  </div>
                )}
            </div>
          )}
        </div>

        {/* Section 2: Location, Qty & Schedule */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-5 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2.5">
            {t.productions.sectionLocationQty}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Outlet */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.productions.labelOutlet}{" "}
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
                <option value={0}>{t.productions.placeholderOutlet}</option>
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

            {/* Warehouse */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.productions.labelWarehouse}{" "}
                <span className="text-destructive">*</span>
              </label>
              <select
                value={warehouseId}
                onChange={(e) => {
                  setWarehouseId(Number(e.target.value));
                  if (errors.warehouse_id) {
                    setErrors((prev) => ({ ...prev, warehouse_id: "" }));
                  }
                }}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value={0}>{t.productions.placeholderWarehouse}</option>
                {warehousesList.map((w) => (
                  <option key={w.id_wirehouse} value={w.id_wirehouse}>
                    {w.wirehouse_name} ({w.wirehouse_code})
                  </option>
                ))}
              </select>
              {errors.warehouse_id && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.warehouse_id}
                </p>
              )}
            </div>

            {/* Qty & Unit */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.productions.labelQty}{" "}
                  <span className="text-destructive">*</span>
                </label>
                <input
                  type="number"
                  min="0.001"
                  step="any"
                  value={qty}
                  onChange={(e) => {
                    setQty(e.target.value);
                    if (errors.qty) {
                      setErrors((prev) => ({ ...prev, qty: "" }));
                    }
                  }}
                  placeholder="10"
                  className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs font-mono text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
                />
                {errors.qty && (
                  <p className="text-[11px] text-destructive font-medium">
                    {errors.qty}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.productions.labelUnit}{" "}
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
                  <option value={0}>{t.productions.placeholderUnit}</option>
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
            </div>

            {/* Production Date */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.productions.labelProductionDate}
              </label>
              <input
                type="datetime-local"
                value={productionDate}
                onChange={(e) => setProductionDate(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              />
            </div>

            {/* Created By */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.productions.labelCreatedBy}{" "}
                <span className="text-destructive">*</span>
              </label>
              <select
                value={createdBy}
                onChange={(e) => {
                  setCreatedBy(Number(e.target.value));
                  if (errors.created_by) {
                    setErrors((prev) => ({ ...prev, created_by: "" }));
                  }
                }}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value={0}>
                  {t.productions.placeholderCreatedBy}
                </option>
                {usersList.map((u) => (
                  <option key={u.id_user} value={u.id_user}>
                    {u.name} (@{u.username})
                  </option>
                ))}
              </select>
              {errors.created_by && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.created_by}
                </p>
              )}
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.productions.labelNotes}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.productions.placeholderNotes}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>
        </div>

        {/* Form Footer */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => handleNavigate("/production/productions")}
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl border border-border/80 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer disabled:opacity-50"
          >
            {t.productions.btnCancel}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {isSubmitting
                ? t.productions.btnSaving
                : t.productions.btnSubmitCreate}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
