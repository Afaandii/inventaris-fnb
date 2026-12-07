import React, { useState, useEffect, useCallback, useMemo } from "react";
import { ArrowLeft, Save, Image as ImageIcon, AlertCircle } from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { productService } from "@/services/productService";
import { categoryService } from "@/services/categoryService";
import { ProductFormSkeleton } from "@/components/products/ProductSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { ProductFormData, ProductType } from "@/types/product";
import type { Category } from "@/types/category";

interface ProductFormPageProps {
  mode: "create" | "edit";
  productId?: number;
  onNavigate?: (path: string) => void;
}

export const ProductFormPage: React.FC<ProductFormPageProps> = ({
  mode,
  productId,
  onNavigate,
}) => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const effectiveProductId = productId ?? (id ? Number(id) : undefined);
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

  // Form states
  const [prodName, setProdName] = useState("");
  const [prodCode, setProdCode] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState<number>(0);
  const [prodType, setProdType] = useState<ProductType>("finished");
  const [sku, setSku] = useState("");
  const [prodThumbnail, setProdThumbnail] = useState("");
  const [description, setDescription] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);
  const [isActive, setIsActive] = useState(true);

  const [categoriesList, setCategoriesList] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [thumbError, setThumbError] = useState(false);

  const loadInitialData = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);
    setNotFound(false);

    try {
      const catRes = await categoryService.getAll();
      if (!catRes.isLive) {
        setIsServerDown(true);
        return;
      }

      const activeCategories = catRes.data.filter((c) => c.status === "active");
      setCategoriesList(activeCategories.length > 0 ? activeCategories : catRes.data);

      if (isEdit && effectiveProductId) {
        const prodRes = await productService.getById(effectiveProductId);
        if (!prodRes.isLive) {
          setIsServerDown(true);
          return;
        }
        if (prodRes.notFound || !prodRes.data) {
          setNotFound(true);
          return;
        }

        const prod = prodRes.data;
        setProdName(prod.prod_name);
        setProdCode(prod.prod_code);
        setSlug(prod.slug);
        setCategoryId(prod.category_id);
        setProdType(prod.prod_type || "finished");
        setSku(prod.sku || "");
        setProdThumbnail(prod.prod_thumbnail || "");
        setDescription(prod.description || "");
        setIsAvailable(Boolean(prod.is_available));
        setIsActive(Boolean(prod.is_active));
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [isEdit, effectiveProductId]);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadInitialData();
    }, 0);
    return () => clearTimeout(id);
  }, [loadInitialData]);

  // Prioritize product/menu categories first while keeping other categories available
  const sortedCategories = useMemo(() => {
    const priority = (type: string) =>
      type === "product" ? 0 : type === "menu" ? 1 : 2;
    return [...categoriesList].sort(
      (a, b) => priority(a.type) - priority(b.type),
    );
  }, [categoriesList]);

  const previewSlug = useMemo(() => {
    if (!prodName.trim()) return "";
    return prodName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }, [prodName]);

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!prodName.trim() || prodName.trim().length < 2) {
      nextErrors.prod_name = t.products.valNameRequired;
    }
    if (!categoryId || categoryId < 1) {
      nextErrors.category_id = t.products.valCategoryRequired;
    }
    if (!["raw", "prepared", "finished"].includes(prodType)) {
      nextErrors.prod_type = t.products.valTypeRequired;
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
      const payload: ProductFormData = {
        category_id: categoryId,
        prod_name: prodName.trim(),
        sku: sku.trim(),
        prod_type: prodType,
        is_available: isAvailable,
        is_active: isActive,
        description: description.trim(),
        prod_thumbnail: prodThumbnail.trim(),
      };

      if (isEdit && effectiveProductId) {
        await productService.update(effectiveProductId, payload);
      } else {
        await productService.create(payload);
      }

      handleNavigate("/product/products");
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : t.products.toastError,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <ProductFormSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadInitialData} />;
  }

  if (notFound) {
    return (
      <div className="max-w-4xl mx-auto space-y-4 py-8">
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

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16 animate-in fade-in duration-300">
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
          {isEdit ? t.products.formEditTitle : t.products.formCreateTitle}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isEdit ? t.products.formEditTitle : t.products.formCreateTitle}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {isEdit ? t.products.formEditSubtitle : t.products.formCreateSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleNavigate("/product/products")}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all self-start sm:self-auto cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          <span>{t.products.btnBack}</span>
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
            {t.products.sectionMainInfo}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Product Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.products.labelProdName}{" "}
                <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                value={prodName}
                onChange={(e) => {
                  setProdName(e.target.value);
                  if (errors.prod_name) {
                    setErrors((prev) => ({ ...prev, prod_name: "" }));
                  }
                }}
                placeholder={t.products.placeholderProdName}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              />
              {errors.prod_name && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.prod_name}
                </p>
              )}
            </div>

            {/* Category */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.products.labelCategory}{" "}
                <span className="text-destructive">*</span>
              </label>
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(Number(e.target.value));
                  if (errors.category_id) {
                    setErrors((prev) => ({ ...prev, category_id: "" }));
                  }
                }}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value={0}>{t.products.placeholderCategory}</option>
                {sortedCategories.map((cat) => (
                  <option key={cat.id_category} value={cat.id_category}>
                    {cat.category_name} ({cat.type})
                  </option>
                ))}
              </select>
              {errors.category_id && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.category_id}
                </p>
              )}
            </div>

            {/* Product Type */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.products.labelProdType}{" "}
                <span className="text-destructive">*</span>
              </label>
              <select
                value={prodType}
                onChange={(e) => setProdType(e.target.value as ProductType)}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value="finished">{t.products.typeFinished}</option>
                <option value="prepared">{t.products.typePrepared}</option>
                <option value="raw">{t.products.typeRaw}</option>
              </select>
              <p className="text-[11px] text-muted-foreground">
                {prodType === "raw"
                  ? t.products.typeRawHint
                  : prodType === "prepared"
                    ? t.products.typePreparedHint
                    : t.products.typeFinishedHint}
              </p>
              {errors.prod_type && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.prod_type}
                </p>
              )}
            </div>

            {/* SKU */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.products.labelSku}
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder={t.products.placeholderSku}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs font-mono text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              />
            </div>

            {/* Auto Code Info */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                {t.products.labelProdCode}
              </label>
              <div className="h-10 px-3.5 rounded-xl border border-border/60 bg-muted/40 flex items-center text-xs font-mono text-muted-foreground">
                {isEdit ? prodCode || "—" : t.products.autoCodeHint}
              </div>
            </div>

            {/* Auto Slug Info */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                {t.products.labelSlug}
              </label>
              <div className="h-10 px-3.5 rounded-xl border border-border/60 bg-muted/40 flex items-center text-xs font-mono text-muted-foreground truncate">
                {previewSlug || slug || t.products.autoSlugHint}
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Media & Description */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-5 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2.5">
            {t.products.sectionMediaDesc}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
            <div className="md:col-span-2 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.products.labelThumbnail}
                </label>
                <input
                  type="text"
                  value={prodThumbnail}
                  onChange={(e) => {
                    setProdThumbnail(e.target.value);
                    setThumbError(false);
                  }}
                  placeholder={t.products.placeholderThumbnail}
                  className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.products.labelDescription}
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.products.placeholderDescription}
                  className="w-full p-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30 resize-y"
                />
              </div>
            </div>

            {/* Thumbnail Preview */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-foreground block">
                {t.products.thumbnailPreview}
              </span>
              <div className="aspect-square rounded-2xl border border-dashed border-border/80 bg-muted/30 flex flex-col items-center justify-center overflow-hidden p-2">
                {prodThumbnail.trim() && !thumbError ? (
                  <img
                    src={prodThumbnail.trim()}
                    alt={prodName || "Preview"}
                    className="w-full h-full object-cover rounded-xl"
                    onError={() => setThumbError(true)}
                  />
                ) : (
                  <div className="text-center space-y-1.5 p-3">
                    <ImageIcon className="w-7 h-7 mx-auto text-muted-foreground/60" />
                    <p className="text-[11px] text-muted-foreground">
                      {t.products.thumbnailEmpty}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Status & Availability */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2.5">
            {t.products.sectionStatus}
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
                  {t.products.labelIsAvailable}
                </span>
                <span className="text-[11px] text-muted-foreground block">
                  {t.products.descIsAvailable}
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
                  {t.products.labelIsActive}
                </span>
                <span className="text-[11px] text-muted-foreground block">
                  {t.products.descIsActive}
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Form Footer */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => handleNavigate("/product/products")}
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl border border-border/80 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer disabled:opacity-50"
          >
            {t.products.btnCancel}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {isSubmitting
                ? t.products.btnSaving
                : isEdit
                  ? t.products.btnSaveEdit
                  : t.products.btnSaveCreate}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
