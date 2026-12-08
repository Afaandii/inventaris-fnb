import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Plus,
  ChefHat,
  CheckCircle2,
  Sparkles,
  Boxes,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { recipeService } from "@/services/recipeService";
import { productService } from "@/services/productService";
import { outletService } from "@/services/outletService";
import { RecipeTable } from "@/components/recipes/RecipeTable";
import { RecipeDeleteDialog } from "@/components/recipes/RecipeDeleteDialog";
import { RecipeFilterModal } from "@/components/recipes/RecipeFilterModal";
import { RecipeTableSkeleton } from "@/components/recipes/RecipeSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { Recipe, RecipeFilterCriteria } from "@/types/recipe";
import type { Product } from "@/types/product";
import type { Outlet } from "@/types/outlet";

interface RecipesPageProps {
  onNavigate?: (path: string) => void;
}

export const RecipesPage: React.FC<RecipesPageProps> = ({ onNavigate }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialProductIdParam = Number(searchParams.get("product_id") || "0");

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

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  const [filterCriteria, setFilterCriteria] = useState<RecipeFilterCriteria>({
    dateFrom: "",
    dateTo: "",
    productId: initialProductIdParam > 0 ? initialProductIdParam : "all",
    outletId: "all",
    status: "all",
  });
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingRecipe, setDeletingRecipe] = useState<Recipe | null>(null);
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

  const loadRecipes = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);
    try {
      const [recRes, prodRes, outRes] = await Promise.all([
        recipeService.getAll(),
        productService.getAll(),
        outletService.getAll(),
      ]);

      if (!recRes.isLive) {
        setIsServerDown(true);
      } else {
        setRecipes(recRes.data);
        if (prodRes.isLive) setProducts(prodRes.data);
        if (outRes.isLive) setOutlets(outRes.data);
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadRecipes();
    }, 0);
    return () => clearTimeout(id);
  }, [loadRecipes]);

  const filteredRecipes = useMemo(() => {
    return recipes.filter((item) => {
      if (
        filterCriteria.productId !== "all" &&
        item.product_id !== filterCriteria.productId
      ) {
        return false;
      }

      if (
        filterCriteria.outletId !== "all" &&
        item.outlet_id !== filterCriteria.outletId
      ) {
        return false;
      }

      if (filterCriteria.status === "active" && !item.is_active) {
        return false;
      }
      if (filterCriteria.status === "inactive" && item.is_active) {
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
  }, [recipes, filterCriteria]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCriteria.dateFrom || filterCriteria.dateTo) count++;
    if (filterCriteria.productId !== "all") count++;
    if (filterCriteria.outletId !== "all") count++;
    if (filterCriteria.status !== "all") count++;
    return count;
  }, [filterCriteria]);

  const stats = useMemo(() => {
    const total = recipes.length;
    const active = recipes.filter((r) => r.is_active).length;
    const totalItems = recipes.reduce(
      (sum, r) => sum + (r.RecipeItem?.length ?? 0),
      0,
    );
    const activeProductIds = new Set(
      recipes.filter((r) => r.is_active).map((r) => r.product_id),
    );
    return {
      total,
      active,
      totalItems,
      readyProducts: activeProductIds.size,
    };
  }, [recipes]);

  const handleConfirmDelete = async (target: Recipe) => {
    setIsDeleting(true);
    try {
      await recipeService.delete(target.id_recipe);
      setIsDeleteOpen(false);
      setDeletingRecipe(null);
      showToast(t.recipes.toastDeleteSuccess, "success");
      await loadRecipes();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : t.recipes.toastError,
        "error",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <RecipeTableSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadRecipes} />;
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
        <span className="font-semibold text-foreground">{t.recipes.title}</span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.recipes.title}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {t.recipes.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadRecipes}
            title="Refresh"
            className="p-2.5 rounded-xl border border-border/80 bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleNavigate("/product/recipes/create")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.recipes.addRecipe}</span>
          </button>
        </div>
      </div>

      {/* Stat Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.recipes.statTotal}
            </span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <ChefHat className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">{stats.total}</div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.recipes.statActive}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.active}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.recipes.statTotalItems}
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.totalItems}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.recipes.statProductsWithRecipe}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.readyProducts}
          </div>
        </div>
      </div>

      {/* Data Table */}
      <RecipeTable
        recipes={filteredRecipes}
        products={products}
        outlets={outlets}
        onDetail={(item) =>
          handleNavigate(`/product/recipes/detail/${item.id_recipe}`)
        }
        onEdit={(item) =>
          handleNavigate(`/product/recipes/edit/${item.id_recipe}`)
        }
        onDelete={(item) => {
          setDeletingRecipe(item);
          setIsDeleteOpen(true);
        }}
        onOpenFilter={() => setIsFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Filter Modal */}
      <RecipeFilterModal
        isOpen={isFilterModalOpen}
        criteria={filterCriteria}
        products={products}
        outlets={outlets}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={(newCriteria) => setFilterCriteria(newCriteria)}
        onReset={() =>
          setFilterCriteria({
            dateFrom: "",
            dateTo: "",
            productId: "all",
            outletId: "all",
            status: "all",
          })
        }
      />

      {/* Delete Confirmation */}
      <RecipeDeleteDialog
        isOpen={isDeleteOpen}
        recipe={deletingRecipe}
        onClose={() => {
          setIsDeleteOpen(false);
          setDeletingRecipe(null);
        }}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />
    </div>
  );
};
