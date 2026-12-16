import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ChevronRight,
  ArrowLeft,
  ShoppingBag,
  Receipt,
  ExternalLink,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { salesOrderItemService } from "@/services/salesOrderItemService";
import { salesOrderService } from "@/services/salesOrderService";
import { SalesOrderItemDetailSkeleton } from "@/components/salesOrderItems/SalesOrderItemSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { SalesOrder } from "@/types/salesOrder";
import type { SalesOrderItem } from "@/types/salesOrderItem";

interface SalesOrderItemDetailPageProps {
  onNavigate?: (path: string) => void;
}

export const SalesOrderItemDetailPage: React.FC<
  SalesOrderItemDetailPageProps
> = ({ onNavigate }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t, currentLanguage } = useTranslation();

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

  const [item, setItem] = useState<SalesOrderItem | null>(null);
  const [parentOrder, setParentOrder] = useState<SalesOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const loadDetail = useCallback(async () => {
    const itemId = Number(id);
    if (!itemId || Number.isNaN(itemId)) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setIsServerDown(false);
    setNotFound(false);

    try {
      const res = await salesOrderItemService.getById(itemId);
      if (!res.isLive) {
        setIsServerDown(true);
        return;
      }
      if (res.notFound || !res.data) {
        setNotFound(true);
        return;
      }

      setItem(res.data);

      if (res.data.sales_order_id) {
        const orderRes = await salesOrderService.getById(
          res.data.sales_order_id,
        );
        if (orderRes.data) {
          setParentOrder(orderRes.data);
        }
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadDetail();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDetail]);

  const formatCurrency = useCallback(
    (val: string | number) => {
      const num = typeof val === "string" ? parseFloat(val) : val;
      if (Number.isNaN(num)) return "—";
      return new Intl.NumberFormat(
        currentLanguage === "id" ? "id-ID" : "en-US",
        {
          style: "currency",
          currency: "IDR",
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        },
      ).format(num);
    },
    [currentLanguage],
  );

  const formatDate = useCallback(
    (dateStr?: string) => {
      if (!dateStr) return "—";
      try {
        return new Date(dateStr).toLocaleString(
          currentLanguage === "id" ? "id-ID" : "en-US",
          {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          },
        );
      } catch {
        return dateStr;
      }
    },
    [currentLanguage],
  );

  if (isLoading) {
    return <SalesOrderItemDetailSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadDetail} />;
  }

  if (notFound || !item) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto text-muted-foreground">
          <ShoppingBag className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-foreground">
          {t.salesOrderItems.notFoundTitle}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t.salesOrderItems.notFoundDesc}
        </p>
        <button
          type="button"
          onClick={() => handleNavigate("/sales/sales-order-items")}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.salesOrderItems.btnBack}</span>
        </button>
      </div>
    );
  }

  const productName =
    item.ProductVariant?.Product?.prod_name || "Product";
  const variantName =
    item.ProductVariant?.variant_name || `Variant #${item.product_variant_id}`;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span>{t.salesOrderItems.breadcrumbModule}</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <button
          type="button"
          onClick={() => handleNavigate("/sales/sales-order-items")}
          className="hover:text-foreground transition-colors"
        >
          {t.salesOrderItems.title}
        </button>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-foreground font-medium font-mono">
          #{item.id_sales_order_item}
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">
            {productName} — {variantName}
          </h1>
          <p className="text-xs text-muted-foreground">
            {t.salesOrderItems.detailIdInfo
              .replace("{id}", String(item.id_sales_order_item))
              .replace("{date}", formatDate(item.created_at))}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleNavigate("/sales/sales-order-items")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card hover:bg-muted/60 text-xs font-medium transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.salesOrderItems.btnBack}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              handleNavigate(
                `/sales/sales-orders/detail/${item.sales_order_id}`,
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold transition-colors shadow-sm"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{t.salesOrderItems.btnViewSalesOrder}</span>
          </button>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Item Snapshot Detail */}
        <div className="rounded-2xl border border-border/70 bg-card/80 p-5 space-y-3.5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground border-b border-border/60 pb-2.5 flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-primary" />
            <span>{t.salesOrderItems.sectionItemDetail}</span>
          </h2>
          <div className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrderItems.labelProduct}:
              </span>
              <span className="font-medium text-foreground">{productName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrderItems.labelVariant}:
              </span>
              <span className="font-medium text-foreground">{variantName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrderItems.labelVariantCode}:
              </span>
              <span className="font-mono text-foreground">
                {item.ProductVariant?.variant_code || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrderItems.colQty}:
              </span>
              <span className="font-mono font-semibold text-foreground">
                {item.qty}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrderItems.colUnitPrice}:
              </span>
              <span className="font-mono">
                {formatCurrency(item.unit_price)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrderItems.colDiscount}:
              </span>
              <span className="font-mono text-rose-600 dark:text-rose-400">
                -{formatCurrency(item.discount_amount)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-border/60 font-bold">
              <span>{t.salesOrderItems.colSubtotal}:</span>
              <span className="font-mono text-primary">
                {formatCurrency(item.total_amount)}
              </span>
            </div>
            {item.notes && (
              <div className="pt-2 border-t border-border/50">
                <span className="text-muted-foreground block mb-1">
                  {t.salesOrderItems.labelNotes}:
                </span>
                <p className="text-xs text-foreground bg-muted/40 p-2.5 rounded-xl">
                  {item.notes}
                </p>
              </div>
            )}

            <div className="pt-2 flex flex-wrap gap-2">
              {item.ProductVariant?.product_id && (
                <button
                  type="button"
                  onClick={() =>
                    handleNavigate(
                      `/product/products/detail/${item.ProductVariant?.product_id}`,
                    )
                  }
                  className="text-xs font-medium text-primary hover:underline"
                >
                  {t.salesOrderItems.btnViewProduct} →
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  handleNavigate(
                    `/product/product-variants/detail/${item.product_variant_id}`,
                  )
                }
                className="text-xs font-medium text-primary hover:underline"
              >
                {t.salesOrderItems.btnViewVariant} →
              </button>
            </div>
          </div>
        </div>

        {/* Parent Sales Order Info */}
        <div className="rounded-2xl border border-border/70 bg-card/80 p-5 space-y-3.5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground border-b border-border/60 pb-2.5 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-primary" />
            <span>{t.salesOrderItems.sectionOrderRef}</span>
          </h2>
          <div className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrderItems.labelOrderNumber}:
              </span>
              <button
                type="button"
                onClick={() =>
                  handleNavigate(
                    `/sales/sales-orders/detail/${item.sales_order_id}`,
                  )
                }
                className="font-mono font-semibold text-primary hover:underline"
              >
                {parentOrder?.order_number || `Order #${item.sales_order_id}`}
              </button>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrderItems.labelCustomerName}:
              </span>
              <span className="font-medium text-foreground">
                {parentOrder?.customer_name || "Guest"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrderItems.labelOutlet}:
              </span>
              <span className="font-medium text-foreground">
                {parentOrder?.Outlet?.outlet_name ||
                  (parentOrder ? `#${parentOrder.outlet_id}` : "—")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrderItems.labelOrderType}:
              </span>
              <span className="font-medium uppercase text-foreground">
                {parentOrder?.order_type || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrderItems.labelOrderStatus}:
              </span>
              <span className="font-medium uppercase text-foreground">
                {parentOrder?.status_order || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t.salesOrderItems.labelPaymentStatus}:
              </span>
              <span className="font-medium uppercase text-foreground">
                {parentOrder?.payment_status || "—"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
