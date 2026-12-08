import React, { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  Pencil,
  ExternalLink,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { productVariantService } from "@/services/productVariantService";
import { ProductVariantDetailSkeleton } from "@/components/productVariants/ProductVariantSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { ProductVariant } from "@/types/productVariant";

interface ProductVariantDetailPageProps {
  variantId?: number;
  onNavigate?: (path: string) => void;
}

export const ProductVariantDetailPage: React.FC<
  ProductVariantDetailPageProps
> = ({ variantId, onNavigate }) => {
  const { t, currentLanguage } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const effectiveVariantId = variantId ?? (id ? Number(id) : undefined);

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

  const [variant, setVariant] = useState<ProductVariant | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!effectiveVariantId) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setIsServerDown(false);
    setNotFound(false);

    try {
      const res = await productVariantService.getById(effectiveVariantId);
      if (!res.isLive) {
        setIsServerDown(true);
        return;
      }
      if (res.notFound || !res.data) {
        setNotFound(true);
        return;
      }
      setVariant(res.data);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [effectiveVariantId]);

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

  if (isLoading) {
    return <ProductVariantDetailSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadDetail} />;
  }

  if (notFound || !variant) {
    return (
      <div className="max-w-5xl mx-auto space-y-4 py-8">
        <div className="p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium">
          {t.productVariants.notFoundDesc}
        </div>
        <button
          type="button"
          onClick={() => handleNavigate("/product/product-variants")}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          <span>{t.productVariants.btnBack}</span>
        </button>
      </div>
    );
  }

  const sell = Number(variant.sell_price) || 0;
  const cost = Number(variant.cost_price) || 0;
  const margin = sell - cost;
  const marginPct = sell > 0 ? (margin / sell) * 100 : 0;
  const isPosReady = variant.is_active && variant.is_available;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 animate-in fade-in duration-300">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <button
          type="button"
          onClick={() => handleNavigate("/product/product-variants")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.common.products}
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => handleNavigate("/product/product-variants")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.productVariants.title}
        </button>
        <span>/</span>
        <span className="font-semibold text-foreground">
          {t.productVariants.detailTitle}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {variant.variant_name}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                isPosReady
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
              }`}
            >
              <ShoppingBag className="w-3 h-3" />
              <span>
                {isPosReady
                  ? t.productVariants.posReadyBadge
                  : t.productVariants.posNotReadyBadge}
              </span>
            </span>
          </div>
          <p className="text-xs font-mono text-muted-foreground mt-1">
            {t.productVariants.detailIdInfo
              .replace("{id}", String(variant.id_product_variant))
              .replace("{code}", variant.variant_code)
              .replace("{barcode}", variant.barcode || "—")}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              handleNavigate(
                `/product/product-variants/edit/${variant.id_product_variant}`,
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{t.productVariants.editVariant}</span>
          </button>
          <button
            type="button"
            onClick={() => handleNavigate("/product/product-variants")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
            <span>{t.productVariants.btnBack}</span>
          </button>
        </div>
      </div>

      {/* Main Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Pricing & Margin */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2">
            {t.productVariants.sectionPricing}
          </h2>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-3.5 rounded-xl border border-border/60 bg-muted/30">
              <span className="text-[11px] text-muted-foreground block">
                {t.productVariants.colSellPrice}
              </span>
              <span className="text-lg font-bold text-primary mt-0.5 block">
                {formatCurrency(sell)}
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-border/60 bg-muted/30">
              <span className="text-[11px] text-muted-foreground block">
                {t.productVariants.colCostPrice}
              </span>
              <span className="text-lg font-bold text-foreground mt-0.5 block">
                {formatCurrency(cost)}
              </span>
            </div>
          </div>

          <div
            className={`p-3.5 rounded-xl border text-xs flex items-center justify-between ${
              margin >= 0
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-destructive/30 bg-destructive/10 text-destructive"
            }`}
          >
            <span className="font-semibold">
              {t.productVariants.marginPreviewLabel}
            </span>
            <span className="font-mono font-bold">
              {formatCurrency(margin)} ({marginPct.toFixed(1)}%)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs pt-1">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.productVariants.labelVariantCode}
              </span>
              <span className="font-mono text-foreground bg-muted/60 px-2 py-0.5 rounded-md border border-border/50 inline-block mt-0.5">
                {variant.variant_code}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                Barcode
              </span>
              <span className="font-mono text-foreground">
                {variant.barcode || "—"}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Status & Timestamps */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2">
            {t.productVariants.sectionStatus}
          </h2>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.productVariants.colStatus}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold mt-1 ${
                  variant.is_active
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                    : "bg-muted text-muted-foreground border border-border"
                }`}
              >
                {variant.is_active
                  ? t.productVariants.statusActive
                  : t.productVariants.statusInactive}
              </span>
            </div>

            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.productVariants.colAvailability}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold mt-1 ${
                  variant.is_available
                    ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20"
                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                }`}
              >
                {variant.is_available
                  ? t.productVariants.availableYes
                  : t.productVariants.availableNo}
              </span>
            </div>
          </div>

          <div className="space-y-3 text-xs pt-2 border-t border-border/40">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.productVariants.labelCreatedAt}
              </span>
              <span className="font-medium text-foreground">
                {formatDate(variant.created_at)}
              </span>
            </div>

            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.productVariants.labelUpdatedAt}
              </span>
              <span className="font-medium text-foreground">
                {formatDate(variant.updated_at)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Parent Product Card */}
      <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="w-4 h-4 text-primary" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t.productVariants.sectionParentProduct}
            </h2>
          </div>

          <button
            type="button"
            onClick={() =>
              handleNavigate(`/product/products/detail/${variant.product_id}`)
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            <span>{t.productVariants.viewParentProduct}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <span className="text-[11px] text-muted-foreground block">
              {t.products.labelProdName}
            </span>
            <span className="font-semibold text-foreground">
              {variant.Product?.prod_name || `Product #${variant.product_id}`}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-muted-foreground block">
              {t.products.labelProdCode}
            </span>
            <span className="font-mono text-foreground">
              {variant.Product?.prod_code || "—"}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-muted-foreground block">
              {t.products.labelProdType}
            </span>
            <span className="font-semibold text-foreground uppercase">
              {variant.Product?.prod_type || "—"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
