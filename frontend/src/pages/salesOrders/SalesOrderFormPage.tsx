import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronRight,
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  AlertCircle,
  Info,
  Store,
  UserCheck,
  UtensilsCrossed,
  ShoppingBag,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { salesOrderService } from "@/services/salesOrderService";
import { outletService } from "@/services/outletService";
import { userService } from "@/services/userService";
import { menuItemService } from "@/services/menuItemService";
import { productVariantService } from "@/services/productVariantService";
import { SalesOrderFormSkeleton } from "@/components/salesOrders/SalesOrderSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { Outlet } from "@/types/outlet";
import type { User } from "@/types/user";
import type { ProductVariant } from "@/types/productVariant";
import type { DiningTable, OrderType } from "@/types/salesOrder";

interface SalesOrderFormPageProps {
  onNavigate?: (path: string) => void;
}

interface OrderItemRow {
  rowKey: string;
  product_variant_id: number;
  quantity: number;
  discount_amount: number;
  notes: string;
}

interface VariantOption {
  id_product_variant: number;
  label: string;
  sell_price: number;
}

export const SalesOrderFormPage: React.FC<SalesOrderFormPageProps> = ({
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

  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [diningTables, setDiningTables] = useState<DiningTable[]>([]);
  const [variantOptions, setVariantOptions] = useState<VariantOption[]>([]);
  const [isFallbackCatalog, setIsFallbackCatalog] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false);
  const [isServerDown, setIsServerDown] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form fields
  const [outletId, setOutletId] = useState<number>(0);
  const [cashierId, setCashierId] = useState<number>(0);
  const [orderType, setOrderType] = useState<OrderType>("dine_in");
  const [tableId, setTableId] = useState<number>(0);
  const [customerName, setCustomerName] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [orderDiscount, setOrderDiscount] = useState<number>(0);
  const [taxAmount, setTaxAmount] = useState<number>(0);
  const [serviceCharge, setServiceCharge] = useState<number>(0);
  const [items, setItems] = useState<OrderItemRow[]>([
    {
      rowKey: "row-1",
      product_variant_id: 0,
      quantity: 1,
      discount_amount: 0,
      notes: "",
    },
  ]);

  const loadMasterData = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);
    try {
      const [outletsRes, usersRes, tablesRes] = await Promise.all([
        outletService.getAll(),
        userService.getAll(),
        salesOrderService.getDiningTables(),
      ]);

      if (!outletsRes.isLive && !usersRes.isLive) {
        setIsServerDown(true);
        return;
      }

      setOutlets(outletsRes.data);
      setUsers(usersRes.data);
      setDiningTables(tablesRes.data);

      const firstOutlet = outletsRes.data[0];
      if (firstOutlet) {
        setOutletId(firstOutlet.id_outlet);
      }
      const firstActiveUser =
        usersRes.data.find((u) => u.is_active) ?? usersRes.data[0];
      if (firstActiveUser) {
        setCashierId(firstActiveUser.id_user);
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadMasterData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadMasterData]);

  // Load outlet menu catalog (or fallback to active+available product variants)
  useEffect(() => {
    if (!outletId || outletId <= 0) {
      return;
    }

    let cancelled = false;
    const fetchCatalog = async () => {
      setIsLoadingCatalog(true);
      setIsFallbackCatalog(false);
      try {
        const catRes = await menuItemService.getCatalogByOutlet(outletId);
        if (cancelled) return;

        const options: VariantOption[] = [];
        const seen = new Set<number>();

        if (catRes.data && catRes.data.length > 0) {
          for (const menuItem of catRes.data) {
            const prodName =
              menuItem.Product?.prod_name || `Product #${menuItem.product_id}`;
            const variants = menuItem.Product?.ProductVariant ?? [];
            for (const v of variants) {
              if (
                v.is_active &&
                v.is_available &&
                !seen.has(v.id_product_variant)
              ) {
                seen.add(v.id_product_variant);
                options.push({
                  id_product_variant: v.id_product_variant,
                  label: `${prodName} — ${v.variant_name} (${v.variant_code})`,
                  sell_price: Number(v.sell_price) || 0,
                });
              }
            }
          }
        }

        if (options.length === 0) {
          setIsFallbackCatalog(true);
          const varRes = await productVariantService.getAll({ is_active: true });
          if (cancelled) return;
          for (const v of varRes.data as ProductVariant[]) {
            if (
              v.is_active &&
              v.is_available &&
              !seen.has(v.id_product_variant)
            ) {
              seen.add(v.id_product_variant);
              const prodName =
                v.Product?.prod_name || `Product #${v.product_id}`;
              options.push({
                id_product_variant: v.id_product_variant,
                label: `${prodName} — ${v.variant_name} (${v.variant_code})`,
                sell_price: Number(v.sell_price) || 0,
              });
            }
          }
        }

        setVariantOptions(options);
      } finally {
        if (!cancelled) setIsLoadingCatalog(false);
      }
    };

    fetchCatalog();
    return () => {
      cancelled = true;
    };
  }, [outletId]);

  const outletTables = useMemo(() => {
    return diningTables.filter((tbl) => tbl.outlet_id === outletId);
  }, [diningTables, outletId]);

  const variantPriceMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const opt of variantOptions) {
      map.set(opt.id_product_variant, opt.sell_price);
    }
    return map;
  }, [variantOptions]);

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

  const itemsSubtotal = useMemo(() => {
    return items.reduce((sum, row) => {
      const unitPrice = variantPriceMap.get(row.product_variant_id) ?? 0;
      const rowTotal = Math.max(
        0,
        unitPrice * (row.quantity || 0) - (row.discount_amount || 0),
      );
      return sum + rowTotal;
    }, 0);
  }, [items, variantPriceMap]);

  const estimatedGrandTotal = useMemo(() => {
    return Math.max(
      0,
      itemsSubtotal -
        (orderDiscount || 0) +
        (taxAmount || 0) +
        (serviceCharge || 0),
    );
  }, [itemsSubtotal, orderDiscount, taxAmount, serviceCharge]);

  const handleOutletChange = (newOutletId: number) => {
    setOutletId(newOutletId);
    setTableId(0);
    if (newOutletId <= 0) {
      setVariantOptions([]);
    }
    setItems([
      {
        rowKey: `row-${Date.now()}`,
        product_variant_id: 0,
        quantity: 1,
        discount_amount: 0,
        notes: "",
      },
    ]);
  };

  const handleAddRow = () => {
    setItems((prev) => [
      ...prev,
      {
        rowKey: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        product_variant_id: 0,
        quantity: 1,
        discount_amount: 0,
        notes: "",
      },
    ]);
  };

  const handleRemoveRow = (rowKey: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((r) => r.rowKey !== rowKey));
  };

  const handleUpdateRow = (
    rowKey: string,
    field: keyof OrderItemRow,
    value: string | number,
  ) => {
    setItems((prev) =>
      prev.map((row) =>
        row.rowKey === rowKey ? { ...row, [field]: value } : row,
      ),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!outletId || outletId <= 0) {
      setErrorMsg(t.salesOrders.valOutletRequired);
      return;
    }
    if (!cashierId || cashierId <= 0) {
      setErrorMsg(t.salesOrders.valCashierRequired);
      return;
    }
    if (items.length === 0) {
      setErrorMsg(t.salesOrders.valItemsRequired);
      return;
    }
    for (const row of items) {
      if (
        !row.product_variant_id ||
        row.product_variant_id <= 0 ||
        !row.quantity ||
        row.quantity < 1 ||
        row.discount_amount < 0
      ) {
        setErrorMsg(t.salesOrders.valItemInvalid);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const created = await salesOrderService.create({
        outlet_id: outletId,
        cashier_id: cashierId,
        order_type: orderType,
        table_id: orderType === "dine_in" && tableId > 0 ? tableId : undefined,
        customer_name: customerName.trim(),
        discount_amount: Number(orderDiscount) || 0,
        tax_amount: Number(taxAmount) || 0,
        service_charge: Number(serviceCharge) || 0,
        notes: notes.trim(),
        items: items.map((r) => ({
          product_variant_id: r.product_variant_id,
          quantity: Number(r.quantity),
          discount_amount: Number(r.discount_amount) || 0,
          notes: r.notes.trim(),
        })),
      });

      if (created?.id_sales_order) {
        handleNavigate(`/sales/sales-orders/detail/${created.id_sales_order}`);
      } else {
        handleNavigate("/sales/sales-orders");
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t.salesOrders.toastError,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <SalesOrderFormSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadMasterData} />;
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span>{t.salesOrders.breadcrumbModule}</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <button
          type="button"
          onClick={() => handleNavigate("/sales/sales-orders")}
          className="hover:text-foreground transition-colors"
        >
          {t.salesOrders.title}
        </button>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-foreground font-medium">
          {t.salesOrders.btnCreate}
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {t.salesOrders.createTitle}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            {t.salesOrders.createSubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleNavigate("/sales/sales-orders")}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-muted/60 text-xs font-medium transition-colors self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.salesOrders.btnBack}</span>
        </button>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-xs sm:text-sm text-destructive">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Order Information */}
        <div className="rounded-2xl border border-border/70 bg-card/80 p-5 sm:p-6 space-y-5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground border-b border-border/60 pb-3">
            {t.salesOrders.sectionOrderInfo}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1.5">
                <Store className="w-3.5 h-3.5" />
                {t.salesOrders.labelOutlet}{" "}
                <span className="text-destructive">*</span>
              </label>
              <select
                value={outletId}
                onChange={(e) => handleOutletChange(Number(e.target.value))}
                required
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value={0}>{t.salesOrders.placeholderOutlet}</option>
                {outlets.map((o) => (
                  <option key={o.id_outlet} value={o.id_outlet}>
                    {o.outlet_name} ({o.outlet_code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1.5">
                <UserCheck className="w-3.5 h-3.5" />
                {t.salesOrders.labelCashier}{" "}
                <span className="text-destructive">*</span>
              </label>
              <select
                value={cashierId}
                onChange={(e) => setCashierId(Number(e.target.value))}
                required
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value={0}>{t.salesOrders.placeholderCashier}</option>
                {users.map((u) => (
                  <option key={u.id_user} value={u.id_user}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                {t.salesOrders.labelOrderType}{" "}
                <span className="text-destructive">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setOrderType("dine_in")}
                  className={`flex items-center justify-center gap-2 px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                    orderType === "dine_in"
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <UtensilsCrossed className="w-4 h-4" />
                  <span>{t.salesOrders.typeDineIn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOrderType("takeaway");
                    setTableId(0);
                  }}
                  className={`flex items-center justify-center gap-2 px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                    orderType === "takeaway"
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{t.salesOrders.typeTakeaway}</span>
                </button>
              </div>
            </div>

            {orderType === "dine_in" && (
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  {t.salesOrders.labelTable}
                </label>
                <select
                  value={tableId}
                  onChange={(e) => setTableId(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value={0}>{t.salesOrders.placeholderTable}</option>
                  {outletTables.map((tbl) => (
                    <option key={tbl.id_dining_table} value={tbl.id_dining_table}>
                      {tbl.name} (Cap: {tbl.capacity}) —{" "}
                      {tbl.status_table === "occupied"
                        ? t.salesOrders.tableOccupiedBadge
                        : t.salesOrders.tableAvailableBadge}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                {t.salesOrders.labelCustomerName}
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={t.salesOrders.placeholderCustomerName}
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                {t.salesOrders.labelOrderNotes}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.salesOrders.placeholderOrderNotes}
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>
        </div>

        {/* Order Items */}
        <div className="rounded-2xl border border-border/70 bg-card/80 p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {t.salesOrders.sectionOrderItems}
              </h2>
              <p className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>
                  {isFallbackCatalog
                    ? t.salesOrders.catalogFallbackInfo
                    : t.salesOrders.catalogInfo}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 text-xs font-semibold transition-colors self-start"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.salesOrders.btnAddItem}</span>
            </button>
          </div>

          <div className="space-y-3">
            {items.map((row) => {
              const unitPrice =
                variantPriceMap.get(row.product_variant_id) ?? 0;
              const rowSubtotal = Math.max(
                0,
                unitPrice * (row.quantity || 0) - (row.discount_amount || 0),
              );

              return (
                <div
                  key={row.rowKey}
                  className="p-3.5 rounded-xl border border-border/60 bg-background/60 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
                >
                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                      {t.salesOrders.labelVariant} *
                    </label>
                    <select
                      value={row.product_variant_id}
                      onChange={(e) =>
                        handleUpdateRow(
                          row.rowKey,
                          "product_variant_id",
                          Number(e.target.value),
                        )
                      }
                      disabled={isLoadingCatalog}
                      className="w-full px-2.5 py-2 text-xs sm:text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                    >
                      <option value={0}>
                        {t.salesOrders.placeholderVariant}
                      </option>
                      {variantOptions.map((opt) => (
                        <option
                          key={opt.id_product_variant}
                          value={opt.id_product_variant}
                        >
                          {opt.label} — {formatCurrency(opt.sell_price)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                      {t.salesOrders.labelUnitPrice}
                    </label>
                    <div className="px-2.5 py-2 text-xs sm:text-sm rounded-xl border border-border/60 bg-muted/40 text-foreground font-mono">
                      {formatCurrency(unitPrice)}
                    </div>
                  </div>

                  <div className="md:col-span-1">
                    <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                      {t.salesOrders.labelQty} *
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={row.quantity}
                      onChange={(e) =>
                        handleUpdateRow(
                          row.rowKey,
                          "quantity",
                          Math.max(1, Number(e.target.value) || 1),
                        )
                      }
                      className="w-full px-2.5 py-2 text-xs sm:text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                      {t.salesOrders.labelItemDiscount}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={row.discount_amount}
                      onChange={(e) =>
                        handleUpdateRow(
                          row.rowKey,
                          "discount_amount",
                          Math.max(0, Number(e.target.value) || 0),
                        )
                      }
                      className="w-full px-2.5 py-2 text-xs sm:text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                      {t.salesOrders.labelRowSubtotal}
                    </label>
                    <div className="px-2.5 py-2 text-xs sm:text-sm rounded-xl border border-border/60 bg-muted/40 font-semibold text-foreground font-mono">
                      {formatCurrency(rowSubtotal)}
                    </div>
                  </div>

                  <div className="md:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(row.rowKey)}
                      disabled={items.length <= 1}
                      className="p-2 rounded-xl text-rose-600 hover:bg-rose-500/10 disabled:opacity-30 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="md:col-span-12">
                    <input
                      type="text"
                      value={row.notes}
                      onChange={(e) =>
                        handleUpdateRow(row.rowKey, "notes", e.target.value)
                      }
                      placeholder={t.salesOrders.placeholderItemNotes}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-border/60 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Cost Summary */}
        <div className="rounded-2xl border border-border/70 bg-card/80 p-5 sm:p-6 space-y-5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground border-b border-border/60 pb-3">
            {t.salesOrders.sectionCostSummary}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                {t.salesOrders.labelOrderDiscount}
              </label>
              <input
                type="number"
                min={0}
                value={orderDiscount}
                onChange={(e) =>
                  setOrderDiscount(Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                {t.salesOrders.labelTaxAmount}
              </label>
              <input
                type="number"
                min={0}
                value={taxAmount}
                onChange={(e) =>
                  setTaxAmount(Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                {t.salesOrders.labelServiceCharge}
              </label>
              <input
                type="number"
                min={0}
                value={serviceCharge}
                onChange={(e) =>
                  setServiceCharge(Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-muted/40 border border-border/60 space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{t.salesOrders.labelItemsSubtotal}</span>
              <span className="font-mono">{formatCurrency(itemsSubtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-sm sm:text-base font-bold text-foreground pt-2 border-t border-border/60">
              <span>{t.salesOrders.labelGrandTotal}</span>
              <span className="font-mono text-primary">
                {formatCurrency(estimatedGrandTotal)}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground pt-1">
              {t.salesOrders.serverCalcNote}
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleNavigate("/sales/sales-orders")}
              disabled={isSubmitting}
              className="px-4 py-2.5 text-xs sm:text-sm font-medium rounded-xl border border-border hover:bg-muted/60 transition-colors"
            >
              {t.salesOrders.btnCancel}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>
                {isSubmitting
                  ? t.salesOrders.btnSaving
                  : t.salesOrders.btnSubmitCreate}
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
