import React, { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  Pencil,
  ExternalLink,
  Store,
  UtensilsCrossed,
  Layers,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { menuItemService } from "@/services/menuItemService";
import { MenuItemDetailSkeleton } from "@/components/menuItems/MenuItemSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { MenuItem } from "@/types/menuItem";

interface MenuItemDetailPageProps {
  menuItemId?: number;
  onNavigate?: (path: string) => void;
}

export const MenuItemDetailPage: React.FC<MenuItemDetailPageProps> = ({
  menuItemId,
  onNavigate,
}) => {
  const { t, currentLanguage } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const effectiveMenuItemId = menuItemId ?? (id ? Number(id) : undefined);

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

  const [menuItem, setMenuItem] = useState<MenuItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!effectiveMenuItemId) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setIsServerDown(false);
    setNotFound(false);

    try {
      const res = await menuItemService.getById(effectiveMenuItemId);
      if (!res.isLive) {
        setIsServerDown(true);
        return;
      }
      if (res.notFound || !res.data) {
        setNotFound(true);
        return;
      }
      setMenuItem(res.data);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [effectiveMenuItemId]);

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
    return <MenuItemDetailSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadDetail} />;
  }

  if (notFound || !menuItem) {
    return (
      <div className="max-w-5xl mx-auto space-y-4 py-8">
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

  const prodName =
    menuItem.Product?.prod_name || `Product #${menuItem.product_id}`;
  const outletName =
    menuItem.Outlet?.outlet_name || `Outlet #${menuItem.outlet_id}`;
  const variants = menuItem.Product?.ProductVariant ?? [];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 animate-in fade-in duration-300">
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
          {t.menuItems.detailTitle}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {prodName}
            </h1>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                menuItem.is_available
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
              }`}
            >
              {menuItem.is_available
                ? t.menuItems.availableYes
                : t.menuItems.availableNo}
            </span>
          </div>
          <p className="text-xs font-mono text-muted-foreground mt-1">
            {t.menuItems.detailIdInfo
              .replace("{id}", String(menuItem.id_menu_item))
              .replace("{order}", String(menuItem.sort_order))}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              handleNavigate(
                `/product/menu-items/edit/${menuItem.id_menu_item}`,
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{t.menuItems.editMenuItem}</span>
          </button>
          <button
            type="button"
            onClick={() => handleNavigate("/product/menu-items")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
            <span>{t.menuItems.btnBack}</span>
          </button>
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Outlet Assignment */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 border-b border-border/50 pb-2">
            <Store className="w-4 h-4 text-primary" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t.menuItems.sectionMainInfo}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.menuItems.colOutlet}
              </span>
              <span className="font-semibold text-foreground">{outletName}</span>
            </div>

            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.menuItems.colSortOrder}
              </span>
              <span className="font-mono font-bold text-primary">
                #{menuItem.sort_order}
              </span>
            </div>
          </div>

          <div className="space-y-2 text-xs pt-2 border-t border-border/40">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.menuItems.labelCreatedAt}
              </span>
              <span className="font-medium text-foreground">
                {formatDate(menuItem.created_at)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.menuItems.labelUpdatedAt}
              </span>
              <span className="font-medium text-foreground">
                {formatDate(menuItem.updated_at)}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Parent Product */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-border/50 pb-2">
            <div className="flex items-center gap-2">
              <UtensilsCrossed className="w-4 h-4 text-primary" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {t.menuItems.sectionParentProduct}
              </h2>
            </div>

            <button
              type="button"
              onClick={() =>
                handleNavigate(`/product/products/detail/${menuItem.product_id}`)
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              <span>{t.menuItems.viewProductDetail}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.products.labelProdName}
              </span>
              <span className="font-semibold text-foreground">{prodName}</span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.products.labelProdCode}
              </span>
              <span className="font-mono text-foreground">
                {menuItem.Product?.prod_code || "—"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.products.labelCategory}
              </span>
              <span className="font-medium text-foreground">
                {menuItem.Product?.Category?.category_name || "—"}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.products.labelProdType}
              </span>
              <span className="font-semibold text-foreground uppercase">
                {menuItem.Product?.prod_type || "—"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Product Variants List */}
      <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex items-center gap-2 border-b border-border/50 pb-3">
          <Layers className="w-4 h-4 text-primary" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {t.products.sectionVariants} ({variants.length})
          </h2>
        </div>

        {variants.length === 0 ? (
          <p className="text-xs text-muted-foreground py-2">
            {t.menuItems.noActiveVariants}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {variants.map((v) => {
              const ready = v.is_active && v.is_available;
              return (
                <div
                  key={v.id_product_variant}
                  onClick={() =>
                    handleNavigate(
                      `/product/product-variants/detail/${v.id_product_variant}`,
                    )
                  }
                  className="p-3.5 rounded-xl border border-border/60 bg-muted/25 hover:bg-muted/50 transition-colors text-xs space-y-1.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {v.variant_name}
                    </span>
                    <span className="font-bold text-primary">
                      {formatCurrency(v.sell_price)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-muted-foreground">
                      {v.variant_code}
                    </span>
                    <span
                      className={`font-semibold ${
                        ready
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {ready
                        ? t.productVariants.posReadyBadge
                        : t.productVariants.posNotReadyBadge}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
