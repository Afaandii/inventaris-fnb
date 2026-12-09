import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Plus,
  UtensilsCrossed,
  CheckCircle2,
  Store,
  ShoppingBag,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { menuItemService } from "@/services/menuItemService";
import { productService } from "@/services/productService";
import { outletService } from "@/services/outletService";
import { MenuItemTable } from "@/components/menuItems/MenuItemTable";
import { MenuItemDeleteDialog } from "@/components/menuItems/MenuItemDeleteDialog";
import { MenuItemFilterModal } from "@/components/menuItems/MenuItemFilterModal";
import { MenuItemTableSkeleton } from "@/components/menuItems/MenuItemSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { MenuItem, MenuItemFilterCriteria } from "@/types/menuItem";
import type { Product } from "@/types/product";
import type { Outlet } from "@/types/outlet";

interface MenuItemsPageProps {
  onNavigate?: (path: string) => void;
}

export const MenuItemsPage: React.FC<MenuItemsPageProps> = ({ onNavigate }) => {
  const { t, currentLanguage } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialOutletIdParam = Number(searchParams.get("outlet_id") || "0");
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

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  // Catalog preview per outlet state
  const [previewOutletId, setPreviewOutletId] = useState<number>(
    initialOutletIdParam > 0 ? initialOutletIdParam : 0,
  );
  const [catalogItems, setCatalogItems] = useState<MenuItem[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false);

  const [filterCriteria, setFilterCriteria] = useState<MenuItemFilterCriteria>({
    dateFrom: "",
    dateTo: "",
    outletId: initialOutletIdParam > 0 ? initialOutletIdParam : "all",
    productId: initialProductIdParam > 0 ? initialProductIdParam : "all",
    availability: "all",
  });
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingMenuItem, setDeletingMenuItem] = useState<MenuItem | null>(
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

  const loadMenuItems = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);
    try {
      const [menuRes, prodRes, outRes] = await Promise.all([
        menuItemService.getAll(),
        productService.getAll(),
        outletService.getAll(),
      ]);

      if (!menuRes.isLive) {
        setIsServerDown(true);
      } else {
        setMenuItems(menuRes.data);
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
      void loadMenuItems();
    }, 0);
    return () => clearTimeout(id);
  }, [loadMenuItems]);

  const loadOutletCatalog = useCallback(async (outletId: number) => {
    if (outletId <= 0) {
      setCatalogItems([]);
      return;
    }
    setIsLoadingCatalog(true);
    try {
      const res = await menuItemService.getCatalogByOutlet(outletId);
      if (res.isLive && !res.error) {
        setCatalogItems(res.data);
      } else {
        setCatalogItems([]);
      }
    } finally {
      setIsLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    if (previewOutletId <= 0) return;
    const id = setTimeout(() => {
      void loadOutletCatalog(previewOutletId);
    }, 0);
    return () => clearTimeout(id);
  }, [previewOutletId, loadOutletCatalog]);

  const filteredMenuItems = useMemo(() => {
    return menuItems.filter((item) => {
      if (
        filterCriteria.outletId !== "all" &&
        item.outlet_id !== filterCriteria.outletId
      ) {
        return false;
      }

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
  }, [menuItems, filterCriteria]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCriteria.dateFrom || filterCriteria.dateTo) count++;
    if (filterCriteria.outletId !== "all") count++;
    if (filterCriteria.productId !== "all") count++;
    if (filterCriteria.availability !== "all") count++;
    return count;
  }, [filterCriteria]);

  const stats = useMemo(() => {
    const total = menuItems.length;
    const available = menuItems.filter((m) => m.is_available).length;
    const uniqueOutlets = new Set(menuItems.map((m) => m.outlet_id)).size;
    const posReady = menuItems.filter((m) => {
      if (!m.is_available) return false;
      const variants = m.Product?.ProductVariant ?? [];
      return variants.some((v) => v.is_active && v.is_available);
    }).length;

    return { total, available, uniqueOutlets, posReady };
  }, [menuItems]);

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

  const handleConfirmDelete = async (target: MenuItem) => {
    setIsDeleting(true);
    try {
      await menuItemService.delete(target.id_menu_item);
      setIsDeleteOpen(false);
      setDeletingMenuItem(null);
      showToast(t.menuItems.toastDeleteSuccess, "success");
      await loadMenuItems();
      if (previewOutletId > 0) {
        await loadOutletCatalog(previewOutletId);
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : t.menuItems.toastError,
        "error",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <MenuItemTableSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadMenuItems} />;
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
          {t.menuItems.title}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.menuItems.title}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {t.menuItems.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadMenuItems}
            title="Refresh"
            className="p-2.5 rounded-xl border border-border/80 bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleNavigate("/product/menu-items/create")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.menuItems.addMenuItem}</span>
          </button>
        </div>
      </div>

      {/* Stat Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.menuItems.statTotal}
            </span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <UtensilsCrossed className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">{stats.total}</div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.menuItems.statAvailable}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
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
              {t.menuItems.statOutlets}
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Store className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.uniqueOutlets}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.menuItems.statPosReady}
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

      {/* Preview Katalog POS per Outlet */}
      <div className="rounded-2xl border border-border/70 bg-card/90 p-5 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-primary" />
              <span>{t.menuItems.catalogPreviewTitle}</span>
            </h2>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {t.menuItems.catalogPreviewDesc}
            </p>
          </div>

          <select
            value={previewOutletId}
            onChange={(e) => {
              const id = Number(e.target.value);
              setPreviewOutletId(id);
              if (id === 0) setCatalogItems([]);
            }}
            className="h-9 px-3 rounded-xl border border-border/80 bg-background text-xs font-medium text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30 sm:w-72"
          >
            <option value={0}>{t.menuItems.selectOutletPreview}</option>
            {outlets.map((o) => (
              <option key={o.id_outlet} value={o.id_outlet}>
                {o.outlet_name} ({o.outlet_code})
              </option>
            ))}
          </select>
        </div>

        {previewOutletId > 0 && (
          <div className="pt-2 border-t border-border/50">
            {isLoadingCatalog ? (
              <p className="text-xs text-muted-foreground py-2">
                {t.menuItems.catalogLoading}
              </p>
            ) : catalogItems.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                {t.menuItems.catalogEmpty}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {catalogItems.map((c) => {
                  const variants = c.Product?.ProductVariant ?? [];
                  return (
                    <div
                      key={c.id_menu_item}
                      onClick={() =>
                        handleNavigate(
                          `/product/menu-items/detail/${c.id_menu_item}`,
                        )
                      }
                      className="p-3.5 rounded-xl border border-border/70 bg-muted/25 hover:bg-muted/50 transition-colors text-xs space-y-2 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-foreground">
                            {c.Product?.prod_name || `Product #${c.product_id}`}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {c.Product?.Category?.category_name || "—"}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-mono text-[11px] font-bold">
                          #{c.sort_order}
                        </span>
                      </div>

                      {variants.length === 0 ? (
                        <div className="text-[11px] text-amber-600 dark:text-amber-400">
                          {t.menuItems.noActiveVariants}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {variants.map((v) => (
                            <span
                              key={v.id_product_variant}
                              className="px-2 py-0.5 rounded-md bg-background border border-border/60 text-[11px] text-foreground"
                            >
                              {v.variant_name}:{" "}
                              <span className="font-semibold text-primary">
                                {formatCurrency(v.sell_price)}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Data Table */}
      <MenuItemTable
        menuItems={filteredMenuItems}
        products={products}
        outlets={outlets}
        onDetail={(item) =>
          handleNavigate(`/product/menu-items/detail/${item.id_menu_item}`)
        }
        onEdit={(item) =>
          handleNavigate(`/product/menu-items/edit/${item.id_menu_item}`)
        }
        onDelete={(item) => {
          setDeletingMenuItem(item);
          setIsDeleteOpen(true);
        }}
        onOpenFilter={() => setIsFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Filter Modal */}
      <MenuItemFilterModal
        isOpen={isFilterModalOpen}
        criteria={filterCriteria}
        outlets={outlets}
        products={products}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={(newCriteria) => setFilterCriteria(newCriteria)}
        onReset={() =>
          setFilterCriteria({
            dateFrom: "",
            dateTo: "",
            outletId: "all",
            productId: "all",
            availability: "all",
          })
        }
      />

      {/* Delete Confirmation */}
      <MenuItemDeleteDialog
        isOpen={isDeleteOpen}
        menuItem={deletingMenuItem}
        onClose={() => {
          setIsDeleteOpen(false);
          setDeletingMenuItem(null);
        }}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />
    </div>
  );
};
