import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Plus,
  Boxes,
  ChefHat,
  Sparkles,
  CheckCircle2,
  ChevronRight,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { recipeItemService } from "@/services/recipeItemService";
import { recipeService } from "@/services/recipeService";
import { ingredientService } from "@/services/ingredientService";
import { RecipeItemTable } from "@/components/recipeItems/RecipeItemTable";
import { RecipeItemDeleteDialog } from "@/components/recipeItems/RecipeItemDeleteDialog";
import { RecipeItemFilterModal } from "@/components/recipeItems/RecipeItemFilterModal";
import { RecipeItemTableSkeleton } from "@/components/recipeItems/RecipeItemSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { RecipeItem, RecipeItemFilterCriteria } from "@/types/recipeItem";
import type { Recipe } from "@/types/recipe";
import type { Ingredient, Unit } from "@/types/ingredient";

interface RecipeItemsPageProps {
  onNavigate?: (path: string) => void;
}

export const RecipeItemsPage: React.FC<RecipeItemsPageProps> = ({
  onNavigate,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialRecipeIdParam = Number(searchParams.get("recipe_id") || "0");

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

  const [items, setItems] = useState<RecipeItem[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  const [filterCriteria, setFilterCriteria] =
    useState<RecipeItemFilterCriteria>({
      dateFrom: "",
      dateTo: "",
      recipeId: initialRecipeIdParam > 0 ? initialRecipeIdParam : "all",
      ingredientId: "all",
      unitId: "all",
    });
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<RecipeItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<"success" | "error">("success");

  const showToast = useCallback(
    (msg: string, type: "success" | "error" = "success") => {
      setToastType(type);
      setToastMessage(msg);
      setTimeout(() => {
        setToastMessage(null);
      }, 3500);
    },
    [],
  );

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);
    try {
      const [itemRes, recRes, ingRes, unitRes] = await Promise.all([
        recipeItemService.getAll(),
        recipeService.getAll(),
        ingredientService.getAll(),
        ingredientService.getUnits(),
      ]);

      if (!itemRes.isLive) {
        setIsServerDown(true);
      } else {
        setItems(itemRes.data);
        if (recRes.isLive) setRecipes(recRes.data);
        if (ingRes.isLive) setIngredients(ingRes.data);
        if (unitRes.isLive) setUnits(unitRes.data);
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(id);
  }, [loadData]);

  const recipeMap = useMemo(() => {
    const map = new Map<number, Recipe>();
    recipes.forEach((r) => map.set(r.id_recipe, r));
    return map;
  }, [recipes]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (
        filterCriteria.recipeId !== "all" &&
        item.recipe_id !== filterCriteria.recipeId
      ) {
        return false;
      }

      if (
        filterCriteria.ingredientId !== "all" &&
        item.ingredient_id !== filterCriteria.ingredientId
      ) {
        return false;
      }

      if (
        filterCriteria.unitId !== "all" &&
        item.unit_id !== filterCriteria.unitId
      ) {
        return false;
      }

      if (filterCriteria.dateFrom && item.created_at) {
        const created = item.created_at.slice(0, 10);
        if (created < filterCriteria.dateFrom) return false;
      }

      if (filterCriteria.dateTo && item.created_at) {
        const created = item.created_at.slice(0, 10);
        if (created > filterCriteria.dateTo) return false;
      }

      return true;
    });
  }, [items, filterCriteria]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCriteria.dateFrom || filterCriteria.dateTo) count++;
    if (filterCriteria.recipeId !== "all") count++;
    if (filterCriteria.ingredientId !== "all") count++;
    if (filterCriteria.unitId !== "all") count++;
    return count;
  }, [filterCriteria]);

  const stats = useMemo(() => {
    const total = items.length;
    const uniqueRecipes = new Set(items.map((i) => i.recipe_id)).size;
    const uniqueIngredients = new Set(items.map((i) => i.ingredient_id)).size;
    const activeRecipeItems = items.filter((i) => {
      const rec = recipeMap.get(i.recipe_id) || i.Recipe;
      return Boolean(rec?.is_active);
    }).length;
    return { total, uniqueRecipes, uniqueIngredients, activeRecipeItems };
  }, [items, recipeMap]);

  const selectedRecipe =
    filterCriteria.recipeId !== "all"
      ? recipeMap.get(filterCriteria.recipeId)
      : undefined;

  const createPath =
    filterCriteria.recipeId !== "all"
      ? `/product/recipe-items/create?recipe_id=${filterCriteria.recipeId}`
      : "/product/recipe-items/create";

  const handleConfirmDelete = async (target: RecipeItem) => {
    setIsDeleting(true);
    try {
      await recipeItemService.delete(target.id_recipe_item);
      setIsDeleteOpen(false);
      setDeletingItem(null);
      showToast(t.recipeItems.toastDeleteSuccess, "success");
      await loadData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : t.recipeItems.toastError,
        "error",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <RecipeItemTableSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadData} />;
  }

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-300">
      {toastMessage && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-semibold animate-in slide-in-from-bottom-4 duration-200 ${
            toastType === "success"
              ? "bg-emerald-600 text-white border-emerald-500"
              : "bg-destructive text-destructive-foreground border-destructive"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span>{t.common.products}</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-foreground">
          {t.recipeItems.title}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.recipeItems.title}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {t.recipeItems.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadData}
            title="Refresh"
            className="p-2.5 rounded-xl border border-border/80 bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleNavigate(createPath)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.recipeItems.addItem}</span>
          </button>
        </div>
      </div>

      {/* Filtered Recipe Context Banner */}
      {filterCriteria.recipeId !== "all" && (
        <div className="p-4 rounded-2xl border border-primary/30 bg-primary/5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
          <div>
            <span className="text-muted-foreground">
              {t.recipeItems.filteredBannerTitle}{" "}
            </span>
            <span className="font-semibold text-foreground">
              {selectedRecipe
                ? `${selectedRecipe.Product?.prod_name || `Product #${selectedRecipe.product_id}`} (${selectedRecipe.recipe_version}) — ${selectedRecipe.Outlet?.outlet_name || `Outlet #${selectedRecipe.outlet_id}`}`
                : `Recipe #${filterCriteria.recipeId}`}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleNavigate(
                  `/product/recipes/detail/${filterCriteria.recipeId}`,
                )
              }
              className="inline-flex items-center gap-1 text-primary font-semibold hover:underline cursor-pointer"
            >
              <span>{t.recipeItems.backToRecipeDetail}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterCriteria((prev) => ({ ...prev, recipeId: "all" }));
                setSearchParams({});
              }}
              className="px-3 py-1.5 rounded-xl border border-border/80 bg-card hover:bg-muted text-xs font-medium text-foreground cursor-pointer"
            >
              {t.recipeItems.showAllRecipesBtn}
            </button>
          </div>
        </div>
      )}

      {/* Stat Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.recipeItems.statTotal}
            </span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">{stats.total}</div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.recipeItems.statRecipes}
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <ChefHat className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.uniqueRecipes}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.recipeItems.statIngredients}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.uniqueIngredients}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.recipeItems.statActiveRecipeItems}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.activeRecipeItems}
          </div>
        </div>
      </div>

      {/* Data Table */}
      <RecipeItemTable
        items={filteredItems}
        recipes={recipes}
        onDetail={(item) =>
          handleNavigate(`/product/recipe-items/detail/${item.id_recipe_item}`)
        }
        onEdit={(item) =>
          handleNavigate(`/product/recipe-items/edit/${item.id_recipe_item}`)
        }
        onDelete={(item) => {
          setDeletingItem(item);
          setIsDeleteOpen(true);
        }}
        onOpenFilter={() => setIsFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Filter Modal */}
      <RecipeItemFilterModal
        isOpen={isFilterModalOpen}
        criteria={filterCriteria}
        recipes={recipes}
        ingredients={ingredients}
        units={units}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={(newCriteria) => setFilterCriteria(newCriteria)}
        onReset={() => {
          setFilterCriteria({
            dateFrom: "",
            dateTo: "",
            recipeId: "all",
            ingredientId: "all",
            unitId: "all",
          });
          setSearchParams({});
        }}
      />

      {/* Delete Confirmation */}
      <RecipeItemDeleteDialog
        isOpen={isDeleteOpen}
        item={deletingItem}
        recipe={
          deletingItem ? recipeMap.get(deletingItem.recipe_id) : undefined
        }
        onClose={() => {
          setIsDeleteOpen(false);
          setDeletingItem(null);
        }}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />
    </div>
  );
};
