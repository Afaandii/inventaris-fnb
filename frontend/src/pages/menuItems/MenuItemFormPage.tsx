import React, { useState, useEffect, useCallback, useMemo } from "react";
import { ArrowLeft, Save, AlertCircle, AlertTriangle } from "lucide-react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { menuItemService } from "@/services/menuItemService";
import { productService } from "@/services/productService";
import { outletService } from "@/services/outletService";
import { MenuItemFormSkeleton } from "@/components/menuItems/MenuItemSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { MenuItem, MenuItemFormData } from "@/types/menuItem";
import type { Product } from "@/types/product";
import type { Outlet } from "@/types/outlet";

interface MenuItemFormPageProps {
  mode: "create" | "edit";
  menuItemId?: number;
  onNavigate?: (path: string) => void;
}

export const MenuItemFormPage: React.FC<MenuItemFormPageProps> = ({
  mode,
  menuItemId,
  onNavigate,
}) => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const effectiveMenuItemId = menuItemId ?? (id ? Number(id) : undefined);
  const prefillProductId = Number(searchParams.get("product_id") || "0");
  const prefillOutletId = Number(searchParams.get("outlet_id") || "0");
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

  const [productId, setProductId] = useState<number>(
    prefillProductId > 0 ? prefillProductId : 0,
  );
  const [outletId, setOutletId] = useState<number>(
    prefillOutletId > 0 ? prefillOutletId : 0,
  );
  const [sortOrder, setSortOrder] = useState<string>("1");
  const [isAvailable, setIsAvailable] = useState(true);

  const [productsList, setProductsList] = useState<Product[]>([]);
  const [outletsList, setOutletsList] = useState<Outlet[]>([]);
  const [existingMenuItems, setExistingMenuItems] = useState<MenuItem[]>([]);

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
      const [prodRes, outRes, existingRes] = await Promise.all([
        productService.getAll(),
        outletService.getAll(),
        menuItemService.getAll(),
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
      if (existingRes.isLive) {
        setExistingMenuItems(existingRes.data);
      }

      if (isEdit && effectiveMenuItemId) {
        const itemRes = await menuItemService.getById(effectiveMenuItemId);
        if (!itemRes.isLive) {
          setIsServerDown(true);
          return;
        }
        if (itemRes.notFound || !itemRes.data) {
          setNotFound(true);
          return;
        }

        const item = itemRes.data;
        setProductId(item.product_id);
        setOutletId(item.outlet_id);
        setSortOrder(String(item.sort_order ?? 0));
        setIsAvailable(Boolean(item.is_available));
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [isEdit, effectiveMenuItemId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadInitialData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadInitialData]);

  const isDuplicateCombo = useMemo(() => {
    if (isEdit || productId <= 0 || outletId <= 0) return false;
    return existingMenuItems.some(
      (m) => m.product_id === productId && m.outlet_id === outletId,
    );
  }, [isEdit, productId, outletId, existingMenuItems]);

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!productId || productId < 1) {
      nextErrors.product_id = t.menuItems.valProductRequired;
    }
    if (!outletId || outletId < 1) {
      nextErrors.outlet_id = t.menuItems.valOutletRequired;
    }
    const orderNum = Number(sortOrder);
    if (Number.isNaN(orderNum) || orderNum < 0) {
      nextErrors.sort_order = t.menuItems.valSortOrderInvalid;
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
      const payload: MenuItemFormData = {
        product_id: productId,
        outlet_id: outletId,
        sort_order: Number(sortOrder) || 0,
        is_available: isAvailable,
      };

      if (isEdit && effectiveMenuItemId) {
        await menuItemService.update(effectiveMenuItemId, payload);
      } else {
        await menuItemService.create(payload);
      }

      handleNavigate("/product/menu-items");
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : t.menuItems.toastError,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <MenuItemFormSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadInitialData} />;
  }

  if (notFound) {
    return (
      <div className="max-w-4xl mx-auto space-y-4 py-8">
        <div className="p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium">
          {t.menuItems.notFoundDesc}
        </div>
        <button
          type="button"
          onClick={() => handleNavigate("/product/menu-items")}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          <span>{t.menuItems.btnBack}</span>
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
          onClick={() => handleNavigate("/product/menu-items")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.common.products}
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => handleNavigate("/product/menu-items")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.menuItems.title}
        </button>
        <span>/</span>
        <span className="font-semibold text-foreground">
          {isEdit ? t.menuItems.formEditTitle : t.menuItems.formCreateTitle}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isEdit ? t.menuItems.formEditTitle : t.menuItems.formCreateTitle}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {isEdit
              ? t.menuItems.formEditSubtitle
              : t.menuItems.formCreateSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleNavigate("/product/menu-items")}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all self-start sm:self-auto cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          <span>{t.menuItems.btnBack}</span>
        </button>
      </div>

      {serverError && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Product & Outlet Assignment */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-5 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2.5">
            {t.menuItems.sectionMainInfo}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Product */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.menuItems.labelProduct}{" "}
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
                <option value={0}>{t.menuItems.placeholderProduct}</option>
                {productsList.map((prod) => (
                  <option key={prod.id_product} value={prod.id_product}>
                    {prod.prod_name} ({prod.prod_code} •{" "}
                    {prod.ProductVariant?.length ?? 0} varian)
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
                {t.menuItems.labelOutlet}{" "}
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
                <option value={0}>{t.menuItems.placeholderOutlet}</option>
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
          </div>

          {isDuplicateCombo && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{t.menuItems.duplicateWarning}</span>
            </div>
          )}
        </div>

        {/* Section 2: Display Order & Availability */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-5 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2.5">
            {t.menuItems.sectionDisplayStatus}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.menuItems.labelSortOrder}
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.target.value);
                  if (errors.sort_order) {
                    setErrors((prev) => ({ ...prev, sort_order: "" }));
                  }
                }}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs font-mono text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              />
              <p className="text-[11px] text-muted-foreground">
                {t.menuItems.descSortOrder}
              </p>
              {errors.sort_order && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.sort_order}
                </p>
              )}
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-border/70 bg-background/60 cursor-pointer hover:bg-muted/40 transition-colors mt-1">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              <div className="space-y-0.5">
                <span className="text-xs font-semibold text-foreground block">
                  {t.menuItems.labelIsAvailable}
                </span>
                <span className="text-[11px] text-muted-foreground block">
                  {t.menuItems.descIsAvailable}
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Form Footer */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => handleNavigate("/product/menu-items")}
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl border border-border/80 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer disabled:opacity-50"
          >
            {t.menuItems.btnCancel}
          </button>
          <button
            type="submit"
            disabled={isSubmitting || isDuplicateCombo}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {isSubmitting
                ? t.menuItems.btnSaving
                : isEdit
                  ? t.menuItems.btnSaveEdit
                  : t.menuItems.btnSaveCreate}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
