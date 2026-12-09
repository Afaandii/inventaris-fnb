import React, { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  Pencil,
  UtensilsCrossed,
  Layers,
  ChefHat,
  Store,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { productService } from "@/services/productService";
import { ProductDetailSkeleton } from "@/components/products/ProductSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { Product } from "@/types/product";

interface ProductDetailPageProps {
  productId?: number;
  onNavigate?: (path: string) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  productId,
  onNavigate,
}) => {
  const { t, currentLanguage } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const effectiveProductId = productId ?? (id ? Number(id) : undefined);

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

  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!effectiveProductId) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setIsServerDown(false);
    setNotFound(false);

    try {
      const res = await productService.getById(effectiveProductId);
      if (!res.isLive) {
        setIsServerDown(true);
        return;
      }
      if (res.notFound || !res.data) {
        setNotFound(true);
        return;
      }
      setProduct(res.data);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [effectiveProductId]);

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

  const formatCurrency = (val: string | number) => {
    const num = typeof val === "string" ? parseFloat(val) : val;
    if (Number.isNaN(num)) return "—";
    return new Intl.NumberFormat(
      currentLanguage === "id" ? "id-ID" : "en-US",
      {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
      },
    ).format(num);
  };

  const getTypeLabel = (prodType?: string) => {
    switch (prodType) {
      case "raw":
        return t.products.typeRaw;
      case "prepared":
        return t.products.typePrepared;
      case "finished":
        return t.products.typeFinished;
      default:
        return prodType || "—";
    }
  };

  if (isLoading) {
    return <ProductDetailSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadDetail} />;
  }

  if (notFound || !product) {
    return (
      <div className="max-w-5xl mx-auto space-y-4 py-8">
        <div className="p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium">
          {t.products.notFoundDesc}
        </div>
        <button
          type="button"
          onClick={() => handleNavigate("/product/products")}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          <span>{t.products.btnBack}</span>
        </button>
      </div>
    );
  }

  const variants = product.ProductVariant ?? [];
  const recipes = product.Recipe ?? [];
  const menuItems = product.MenuItem ?? [];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 animate-in fade-in duration-300">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <button
          type="button"
          onClick={() => handleNavigate("/product/products")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.common.products}
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => handleNavigate("/product/products")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.products.title}
        </button>
        <span>/</span>
        <span className="font-semibold text-foreground">
          {t.products.detailTitle}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {product.prod_name}
            </h1>
            <span
              className={`text-xs font-bold ${
                product.is_active
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-muted-foreground"
              }`}
            >
              • {product.is_active ? t.products.statusActive : t.products.statusInactive}
            </span>
          </div>
          <p className="text-xs font-mono text-muted-foreground mt-1">
            {t.products.detailIdInfo
              .replace("{id}", String(product.id_product))
              .replace("{code}", product.prod_code)
              .replace("{sku}", product.sku || "—")}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              handleNavigate(`/product/products/edit/${product.id_product}`)
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{t.products.editProduct}</span>
          </button>
          <button
            type="button"
            onClick={() => handleNavigate("/product/products")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
            <span>{t.products.btnBack}</span>
          </button>
        </div>
      </div>

      {/* Main Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Main Info */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2">
            {t.products.sectionMainInfo}
          </h2>

          <div className="flex items-start gap-4">
            {product.prod_thumbnail ? (
              <img
                src={product.prod_thumbnail}
                alt={product.prod_name}
                className="w-20 h-20 rounded-2xl object-cover border border-border/70 shrink-0 bg-muted"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                <UtensilsCrossed className="w-8 h-8" />
              </div>
            )}

            <div className="space-y-2 text-xs min-w-0 flex-1">
              <div>
                <span className="text-[11px] text-muted-foreground block">
                  {t.products.labelProdCode}
                </span>
                <span className="font-mono text-foreground bg-muted/60 px-2 py-0.5 rounded-md border border-border/50 inline-block mt-0.5">
                  {product.prod_code}
                </span>
              </div>

              <div>
                <span className="text-[11px] text-muted-foreground block">
                  {t.products.labelSlug}
                </span>
                <span className="font-mono text-foreground/80 break-all">
                  {product.slug || "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs pt-1">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.products.labelCategory}
              </span>
              <span className="font-semibold text-foreground">
                {product.Category?.category_name ||
                  `Kategori #${product.category_id}`}
              </span>
            </div>

            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.products.labelProdType}
              </span>
              <span className="font-semibold text-foreground">
                {getTypeLabel(product.prod_type)}
              </span>
            </div>
          </div>

          <div className="text-xs pt-1">
            <span className="text-[11px] text-muted-foreground block mb-1">
              {t.products.labelDescription}
            </span>
            <p className="text-foreground/90 leading-relaxed whitespace-pre-line">
              {product.description || "—"}
            </p>
          </div>
        </div>

        {/* Card 2: Status & Timestamps */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2">
            {t.products.sectionStatus}
          </h2>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.products.colStatus}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold mt-1 ${
                  product.is_active
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                    : "bg-muted text-muted-foreground border border-border"
                }`}
              >
                {product.is_active
                  ? t.products.statusActive
                  : t.products.statusInactive}
              </span>
            </div>

            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.products.colAvailability}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold mt-1 ${
                  product.is_available
                    ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20"
                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                }`}
              >
                {product.is_available
                  ? t.products.availableYes
                  : t.products.availableNo}
              </span>
            </div>
          </div>

          <div className="space-y-3 text-xs pt-2 border-t border-border/40">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.products.labelCreatedAt}
              </span>
              <span className="font-medium text-foreground">
                {formatDate(product.created_at)}
              </span>
            </div>

            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.products.labelUpdatedAt}
              </span>
              <span className="font-medium text-foreground">
                {formatDate(product.updated_at)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Linked Product Ecosystem Summaries */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Product Variants */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-primary" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {t.products.sectionVariants}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  handleNavigate(
                    `/product/product-variants/create?product_id=${product.id_product}`,
                  )
                }
                className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                + {t.products.addVariantShortcut}
              </button>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-muted text-foreground">
                {variants.length}
              </span>
            </div>
          </div>

          {variants.length === 0 ? (
            <p className="text-xs text-muted-foreground py-3">
              {t.products.noVariants}
            </p>
          ) : (
            <div className="space-y-2.5">
              {variants.map((v) => (
                <div
                  key={v.id_product_variant}
                  onClick={() =>
                    handleNavigate(
                      `/product/product-variants/detail/${v.id_product_variant}`,
                    )
                  }
                  className="p-3 rounded-xl border border-border/60 bg-muted/30 hover:bg-muted/60 transition-colors text-xs space-y-1 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {v.variant_name}
                    </span>
                    <span className="font-bold text-primary">
                      {formatCurrency(v.sell_price)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground font-mono">
                    <span>{v.variant_code}</span>
                    <span>HPP: {formatCurrency(v.cost_price)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recipes */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
            <div className="flex items-center gap-2">
              <ChefHat className="w-4 h-4 text-primary" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {t.products.sectionRecipes}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  handleNavigate(
                    `/product/recipes/create?product_id=${product.id_product}`,
                  )
                }
                className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                + {t.products.addRecipeShortcut}
              </button>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-muted text-foreground">
                {recipes.length}
              </span>
            </div>
          </div>

          {recipes.length === 0 ? (
            <p className="text-xs text-muted-foreground py-3">
              {t.products.noRecipes}
            </p>
          ) : (
            <div className="space-y-2.5">
              {recipes.map((r) => (
                <div
                  key={r.id_recipe}
                  onClick={() =>
                    handleNavigate(`/product/recipes/detail/${r.id_recipe}`)
                  }
                  className="p-3 rounded-xl border border-border/60 bg-muted/30 hover:bg-muted/60 transition-colors text-xs space-y-1 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {r.recipe_version || `Recipe #${r.id_recipe}`}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${
                        r.is_active
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-muted-foreground"
                      }`}
                    >
                      {r.is_active
                        ? t.products.statusActive
                        : t.products.statusInactive}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Yield: {r.yield_qty} {r.yield_unit} •{" "}
                    {r.RecipeItem?.length ?? 0} items
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Menu Items */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 text-primary" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {t.products.sectionMenuItems}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  handleNavigate(
                    `/product/menu-items/create?product_id=${product.id_product}`,
                  )
                }
                className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                + {t.products.addMenuItemShortcut}
              </button>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-muted text-foreground">
                {menuItems.length}
              </span>
            </div>
          </div>

          {menuItems.length === 0 ? (
            <p className="text-xs text-muted-foreground py-3">
              {t.products.noMenuItems}
            </p>
          ) : (
            <div className="space-y-2.5">
              {menuItems.map((m) => (
                <div
                  key={m.id_menu_item}
                  onClick={() =>
                    handleNavigate(`/product/menu-items/detail/${m.id_menu_item}`)
                  }
                  className="p-3 rounded-xl border border-border/60 bg-muted/30 hover:bg-muted/60 transition-colors text-xs space-y-1 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {m.Outlet?.outlet_name || `Outlet #${m.outlet_id}`}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${
                        m.is_available
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {m.is_available
                        ? t.products.availableYes
                        : t.products.availableNo}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground font-mono">
                    Sort Order: {m.sort_order}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
