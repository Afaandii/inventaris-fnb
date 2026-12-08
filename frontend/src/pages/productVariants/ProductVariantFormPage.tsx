import React, { useState, useEffect, useCallback, useMemo } from "react";
import { ArrowLeft, Save, AlertCircle, AlertTriangle } from "lucide-react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { productVariantService } from "@/services/productVariantService";
import { productService } from "@/services/productService";
import { ProductVariantFormSkeleton } from "@/components/productVariants/ProductVariantSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { ProductVariantFormData } from "@/types/productVariant";
import type { Product } from "@/types/product";

interface ProductVariantFormPageProps {
  mode: "create" | "edit";
  variantId?: number;
  onNavigate?: (path: string) => void;
}

export const ProductVariantFormPage: React.FC<ProductVariantFormPageProps> = ({
  mode,
  variantId,
  onNavigate,
}) => {
  const { t, currentLanguage } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const effectiveVariantId = variantId ?? (id ? Number(id) : undefined);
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

  const [productId, setProductId] = useState<number>(
    prefillProductId > 0 ? prefillProductId : 0,
  );
  const [variantName, setVariantName] = useState("");
  const [variantCode, setVariantCode] = useState("");
  const [sellPrice, setSellPrice] = useState<string>("");
  const [costPrice, setCostPrice] = useState<string>("");
  const [barcode, setBarcode] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);
  const [isActive, setIsActive] = useState(true);

  const [productsList, setProductsList] = useState<Product[]>([]);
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
      const prodRes = await productService.getAll();
      if (!prodRes.isLive) {
        setIsServerDown(true);
        return;
      }

      const sorted = [...prodRes.data].sort((a, b) => {
        if (a.is_active === b.is_active) return 0;
        return a.is_active ? -1 : 1;
      });
      setProductsList(sorted);

      if (isEdit && effectiveVariantId) {
        const varRes = await productVariantService.getById(effectiveVariantId);
        if (!varRes.isLive) {
          setIsServerDown(true);
          return;
        }
        if (varRes.notFound || !varRes.data) {
          setNotFound(true);
          return;
        }

        const v = varRes.data;
        setProductId(v.product_id);
        setVariantName(v.variant_name);
        setVariantCode(v.variant_code);
        setSellPrice(String(Number(v.sell_price) || 0));
        setCostPrice(String(Number(v.cost_price) || 0));
        setBarcode(v.barcode || "");
        setIsAvailable(Boolean(v.is_available));
        setIsActive(Boolean(v.is_active));
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [isEdit, effectiveVariantId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadInitialData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadInitialData]);

  const marginInfo = useMemo(() => {
    const sell = parseFloat(sellPrice);
    const cost = parseFloat(costPrice);
    if (Number.isNaN(sell) || Number.isNaN(cost)) {
      return null;
    }
    const diff = sell - cost;
    const pct = sell > 0 ? (diff / sell) * 100 : 0;
    return { diff, pct, isLoss: diff < 0 };
  }, [sellPrice, costPrice]);

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat(currentLanguage === "id" ? "id-ID" : "en-US", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val);

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!productId || productId < 1) {
      nextErrors.product_id = t.productVariants.valProductRequired;
    }
    if (!variantName.trim()) {
      nextErrors.variant_name = t.productVariants.valNameRequired;
    }
    const sell = parseFloat(sellPrice);
    if (Number.isNaN(sell) || sell <= 0) {
      nextErrors.sell_price = t.productVariants.valSellPriceRequired;
    }
    const cost = parseFloat(costPrice);
    if (Number.isNaN(cost) || cost <= 0) {
      nextErrors.cost_price = t.productVariants.valCostPriceRequired;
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
      const payload: ProductVariantFormData = {
        product_id: productId,
        variant_name: variantName.trim(),
        sell_price: parseFloat(sellPrice),
        cost_price: parseFloat(costPrice),
        barcode: barcode.trim(),
        is_available: isAvailable,
        is_active: isActive,
      };

      if (isEdit && effectiveVariantId) {
        await productVariantService.update(effectiveVariantId, payload);
      } else {
        await productVariantService.create(payload);
      }

      handleNavigate("/product/product-variants");
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : t.productVariants.toastError,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <ProductVariantFormSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadInitialData} />;
  }

  if (notFound) {
    return (
      <div className="max-w-4xl mx-auto space-y-4 py-8">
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

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16 animate-in fade-in duration-300">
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
          {isEdit
            ? t.productVariants.formEditTitle
            : t.productVariants.formCreateTitle}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isEdit
              ? t.productVariants.formEditTitle
              : t.productVariants.formCreateTitle}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {isEdit
              ? t.productVariants.formEditSubtitle
              : t.productVariants.formCreateSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleNavigate("/product/product-variants")}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all self-start sm:self-auto cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          <span>{t.productVariants.btnBack}</span>
        </button>
      </div>

      {serverError && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Main Info */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-5 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2.5">
            {t.productVariants.sectionMainInfo}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Parent Product */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.productVariants.labelProduct}{" "}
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
                <option value={0}>
                  {t.productVariants.placeholderProduct}
                </option>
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

            {/* Variant Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.productVariants.labelVariantName}{" "}
                <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                value={variantName}
                onChange={(e) => {
                  setVariantName(e.target.value);
                  if (errors.variant_name) {
                    setErrors((prev) => ({ ...prev, variant_name: "" }));
                  }
                }}
                placeholder={t.productVariants.placeholderVariantName}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              />
              {errors.variant_name && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.variant_name}
                </p>
              )}
            </div>

            {/* Variant Code (Read-only) */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                {t.productVariants.labelVariantCode}
              </label>
              <div className="h-10 px-3.5 rounded-xl border border-border/60 bg-muted/40 flex items-center text-xs font-mono text-muted-foreground">
                {isEdit ? variantCode || "—" : t.productVariants.autoCodeHint}
              </div>
            </div>

            {/* Barcode */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.productVariants.labelBarcode}
              </label>
              <input
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder={t.productVariants.placeholderBarcode}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs font-mono text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Pricing & Margin */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-5 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2.5">
            {t.productVariants.sectionPricing}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.productVariants.labelSellPrice}{" "}
                <span className="text-destructive">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="any"
                value={sellPrice}
                onChange={(e) => {
                  setSellPrice(e.target.value);
                  if (errors.sell_price) {
                    setErrors((prev) => ({ ...prev, sell_price: "" }));
                  }
                }}
                placeholder="18000"
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs font-mono text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              />
              {errors.sell_price && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.sell_price}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.productVariants.labelCostPrice}{" "}
                <span className="text-destructive">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="any"
                value={costPrice}
                onChange={(e) => {
                  setCostPrice(e.target.value);
                  if (errors.cost_price) {
                    setErrors((prev) => ({ ...prev, cost_price: "" }));
                  }
                }}
                placeholder="8000"
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs font-mono text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              />
              {errors.cost_price && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.cost_price}
                </p>
              )}
            </div>
          </div>

          {marginInfo && (
            <div
              className={`p-3.5 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 ${
                marginInfo.isLoss
                  ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {marginInfo.isLoss && <AlertTriangle className="w-4 h-4" />}
                <span>
                  {marginInfo.isLoss
                    ? t.productVariants.marginLossWarning
                    : t.productVariants.marginPreviewLabel}
                </span>
              </div>
              <div className="font-mono font-bold">
                {formatCurrency(marginInfo.diff)} ({marginInfo.pct.toFixed(1)}%)
              </div>
            </div>
          )}
        </div>

        {/* Section 3: Status & POS Availability */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2.5">
            {t.productVariants.sectionStatus}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-border/70 bg-background/60 cursor-pointer hover:bg-muted/40 transition-colors">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              <div className="space-y-0.5">
                <span className="text-xs font-semibold text-foreground block">
                  {t.productVariants.labelIsAvailable}
                </span>
                <span className="text-[11px] text-muted-foreground block">
                  {t.productVariants.descIsAvailable}
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-border/70 bg-background/60 cursor-pointer hover:bg-muted/40 transition-colors">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              <div className="space-y-0.5">
                <span className="text-xs font-semibold text-foreground block">
                  {t.productVariants.labelIsActive}
                </span>
                <span className="text-[11px] text-muted-foreground block">
                  {t.productVariants.descIsActive}
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Form Footer */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => handleNavigate("/product/product-variants")}
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl border border-border/80 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer disabled:opacity-50"
          >
            {t.productVariants.btnCancel}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {isSubmitting
                ? t.productVariants.btnSaving
                : isEdit
                  ? t.productVariants.btnSaveEdit
                  : t.productVariants.btnSaveCreate}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
