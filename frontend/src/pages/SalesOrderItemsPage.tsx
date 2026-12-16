import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  ShoppingBag,
  Layers,
  Tag,
  Wallet,
  ChevronRight,
  RefreshCw,
  Info,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { salesOrderItemService } from "@/services/salesOrderItemService";
import { salesOrderService } from "@/services/salesOrderService";
import { productService } from "@/services/productService";
import { SalesOrderItemTable } from "@/components/salesOrderItems/SalesOrderItemTable";
import { SalesOrderItemFilterModal } from "@/components/salesOrderItems/SalesOrderItemFilterModal";
import { SalesOrderItemTableSkeleton } from "@/components/salesOrderItems/SalesOrderItemSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { SalesOrder } from "@/types/salesOrder";
import type { Product } from "@/types/product";
import type {
  SalesOrderItemFilterCriteria,
  SalesOrderItemWithOrder,
} from "@/types/salesOrderItem";

interface SalesOrderItemsPageProps {
  onNavigate?: (path: string) => void;
}

export const SalesOrderItemsPage: React.FC<SalesOrderItemsPageProps> = ({
  onNavigate,
}) => {
  const { t, currentLanguage } = useTranslation();
  const navigate = useNavigate();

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

  const [items, setItems] = useState<SalesOrderItemWithOrder[]>([]);
  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  const [filterCriteria, setFilterCriteria] =
    useState<SalesOrderItemFilterCriteria>({
      dateFrom: "",
      dateTo: "",
      salesOrderId: "all",
      productId: "all",
      orderStatus: "all",
    });
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);
    try {
      const [itemsRes, ordersRes, productsRes] = await Promise.all([
        salesOrderItemService.getAll(),
        salesOrderService.getAll(),
        productService.getAll(),
      ]);

      if (!itemsRes.isLive) {
        setIsServerDown(true);
        return;
      }

      const orderMap = new Map<number, SalesOrder>();
      for (const order of ordersRes.data) {
        orderMap.set(order.id_sales_order, order);
      }

      const enriched: SalesOrderItemWithOrder[] = itemsRes.data.map((item) => ({
        ...item,
        SalesOrder: orderMap.get(item.sales_order_id),
      }));

      setItems(enriched);
      setSalesOrders(ordersRes.data);
      setProducts(productsRes.data);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (
        filterCriteria.salesOrderId !== "all" &&
        item.sales_order_id !== filterCriteria.salesOrderId
      ) {
        return false;
      }
      if (
        filterCriteria.productId !== "all" &&
        item.ProductVariant?.product_id !== filterCriteria.productId
      ) {
        return false;
      }
      if (
        filterCriteria.orderStatus !== "all" &&
        item.SalesOrder?.status_order !== filterCriteria.orderStatus
      ) {
        return false;
      }

      const dateStr = (item.created_at || "").slice(0, 10);
      if (filterCriteria.dateFrom && dateStr < filterCriteria.dateFrom) {
        return false;
      }
      if (filterCriteria.dateTo && dateStr > filterCriteria.dateTo) {
        return false;
      }
      return true;
    });
  }, [items, filterCriteria]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCriteria.dateFrom) count++;
    if (filterCriteria.dateTo) count++;
    if (filterCriteria.salesOrderId !== "all") count++;
    if (filterCriteria.productId !== "all") count++;
    if (filterCriteria.orderStatus !== "all") count++;
    return count;
  }, [filterCriteria]);

  const stats = useMemo(() => {
    const validItems = items.filter(
      (i) => i.SalesOrder?.status_order !== "cancelled",
    );
    const totalRows = validItems.length;
    const totalQty = validItems.reduce((sum, i) => sum + (i.qty || 0), 0);
    const totalDiscount = validItems.reduce(
      (sum, i) => sum + (Number(i.discount_amount) || 0),
      0,
    );
    const totalRevenue = validItems.reduce(
      (sum, i) => sum + (Number(i.total_amount) || 0),
      0,
    );

    return { totalRows, totalQty, totalDiscount, totalRevenue };
  }, [items]);

  const formatCurrency = useCallback(
    (val: number) => {
      return new Intl.NumberFormat(
        currentLanguage === "id" ? "id-ID" : "en-US",
        {
          style: "currency",
          currency: "IDR",
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        },
      ).format(val);
    },
    [currentLanguage],
  );

  if (isLoading) {
    return <SalesOrderItemTableSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadData} />;
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span>{t.salesOrderItems.breadcrumbModule}</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-foreground font-medium">
          {t.salesOrderItems.title}
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {t.salesOrderItems.title}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            {t.salesOrderItems.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadData()}
            title={t.salesOrderItems.btnRefresh}
            className="p-2.5 rounded-xl border border-border bg-card hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleNavigate("/sales/sales-orders/create")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs sm:text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{t.salesOrderItems.btnCreateOrder}</span>
          </button>
        </div>
      </div>

      {/* Read-only notice */}
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-primary/5 border border-primary/20 text-xs text-muted-foreground">
        <Info className="w-4 h-4 text-primary shrink-0" />
        <span>{t.salesOrderItems.readOnlyInfo}</span>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 backdrop-blur-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.salesOrderItems.statTotalRows}
            </span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.totalRows}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 backdrop-blur-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.salesOrderItems.statTotalQty}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.totalQty}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 backdrop-blur-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.salesOrderItems.statTotalDiscount}
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Tag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-xl font-bold text-foreground truncate">
            {formatCurrency(stats.totalDiscount)}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 backdrop-blur-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.salesOrderItems.statTotalRevenue}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-xl font-bold text-foreground truncate">
            {formatCurrency(stats.totalRevenue)}
          </div>
        </div>
      </div>

      {/* Table */}
      <SalesOrderItemTable
        items={filteredItems}
        onDetail={(item) =>
          handleNavigate(
            `/sales/sales-order-items/detail/${item.id_sales_order_item}`,
          )
        }
        onDetailOrder={(salesOrderId) =>
          handleNavigate(`/sales/sales-orders/detail/${salesOrderId}`)
        }
        onOpenFilter={() => setIsFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Filter Modal */}
      <SalesOrderItemFilterModal
        isOpen={isFilterModalOpen}
        criteria={filterCriteria}
        salesOrders={salesOrders}
        products={products}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={(criteria) => setFilterCriteria(criteria)}
        onReset={() =>
          setFilterCriteria({
            dateFrom: "",
            dateTo: "",
            salesOrderId: "all",
            productId: "all",
            orderStatus: "all",
          })
        }
      />
    </div>
  );
};
