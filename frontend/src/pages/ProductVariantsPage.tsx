import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Plus,
  Layers,
  CheckCircle2,
  Sparkles,
  ShoppingBag,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { productVariantService } from "@/services/productVariantService";
import { productService } from "@/services/productService";
import { ProductVariantTable } from "@/components/productVariants/ProductVariantTable";
import { ProductVariantDeleteDialog } from "@/components/productVariants/ProductVariantDeleteDialog";
import { ProductVariantFilterModal } from "@/components/productVariants/ProductVariantFilterModal";
import { ProductVariantTableSkeleton } from "@/components/productVariants/ProductVariantSkeleton";
import { Server502 } from "@/components/common/Server502";
import type {
  ProductVariant,
  ProductVariantFilterCriteria,
} from "@/types/productVariant";
import type { Product } from "@/types/product";

interface ProductVariantsPageProps {
  onNavigate?: (path: string) => void;
}

export const ProductVariantsPage: React.FC<ProductVariantsPageProps> = ({
  onNavigate,
}) => {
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

  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  const [filterCriteria, setFilterCriteria] =
    useState<ProductVariantFilterCriteria>({
      dateFrom: "",
      dateTo: "",
      productId: initialProductIdParam > 0 ? initialProductIdParam : "all",
      availability: "all",
      status: "all",
    });
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingVariant, setDeletingVariant] = useState<ProductVariant | null>(
    null,
  );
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

  const loadVariants = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);
    try {
      const [varRes, prodRes] = await Promise.all([
        productVariantService.getAll(),
        productService.getAll(),
      ]);

      if (!varRes.isLive) {
        setIsServerDown(true);
      } else {
        setVariants(varRes.data);
        if (prodRes.isLive) {
          setProducts(prodRes.data);
        }
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadVariants();
    }, 0);
    return () => clearTimeout(id);
  }, [loadVariants]);

  const filteredVariants = useMemo(() => {
    return variants.filter((item) => {
      if (
        filterCriteria.productId !== "all" &&
        item.product_id !== filterCriteria.productId
      ) {
        return false;
      }

      if (filterCriteria.availability === "available" && !item.is_available) {
        return false;
      }
      if (filterCriteria.availability === "unavailable" && item.is_available) {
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
  }, [variants, filterCriteria]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCriteria.dateFrom || filterCriteria.dateTo) count++;
    if (filterCriteria.productId !== "all") count++;
    if (filterCriteria.availability !== "all") count++;
    if (filterCriteria.status !== "all") count++;
    return count;
  }, [filterCriteria]);

  const stats = useMemo(() => {
    const total = variants.length;
    const active = variants.filter((v) => v.is_active).length;
    const available = variants.filter((v) => v.is_available).length;
    const posReady = variants.filter(
      (v) => v.is_active && v.is_available,
    ).length;
    return { total, active, available, posReady };
  }, [variants]);

  const handleConfirmDelete = async (target: ProductVariant) => {
    setIsDeleting(true);
    try {
      await productVariantService.delete(target.id_product_variant);
      setIsDeleteOpen(false);
      setDeletingVariant(null);
      showToast(t.productVariants.toastDeleteSuccess, "success");
      await loadVariants();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : t.productVariants.toastError,
        "error",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <ProductVariantTableSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadVariants} />;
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
          {t.productVariants.title}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.productVariants.title}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {t.productVariants.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadVariants}
            title="Refresh"
            className="p-2.5 rounded-xl border border-border/80 bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleNavigate("/product/product-variants/create")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.productVariants.addVariant}</span>
          </button>
        </div>
      </div>

      {/* Stat Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.productVariants.statTotal}
            </span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">{stats.total}</div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.productVariants.statActive}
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
              {t.productVariants.statAvailable}
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.available}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.productVariants.statPosReady}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.posReady}
          </div>
        </div>
      </div>

      {/* Data Table */}
      <ProductVariantTable
        variants={filteredVariants}
        products={products}
        onDetail={(item) =>
          handleNavigate(
            `/product/product-variants/detail/${item.id_product_variant}`,
          )
        }
        onEdit={(item) =>
          handleNavigate(
            `/product/product-variants/edit/${item.id_product_variant}`,
          )
        }
        onDelete={(item) => {
          setDeletingVariant(item);
          setIsDeleteOpen(true);
        }}
        onOpenFilter={() => setIsFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Filter Modal */}
      <ProductVariantFilterModal
        isOpen={isFilterModalOpen}
        criteria={filterCriteria}
        products={products}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={(newCriteria) => setFilterCriteria(newCriteria)}
        onReset={() =>
          setFilterCriteria({
            dateFrom: "",
            dateTo: "",
            productId: "all",
            availability: "all",
            status: "all",
          })
        }
      />

      {/* Delete Confirmation */}
      <ProductVariantDeleteDialog
        isOpen={isDeleteOpen}
        variant={deletingVariant}
        onClose={() => {
          setIsDeleteOpen(false);
          setDeletingVariant(null);
        }}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />
    </div>
  );
};
