import React, { useState, useEffect, useCallback, useMemo } from "react";
import { ArrowLeft, Save, AlertCircle, Plus, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { purchaseOrderService } from "@/services/purchaseOrderService";
import { ingredientService } from "@/services/ingredientService";
import { wirehouseService } from "@/services/wirehouseService";
import { userService } from "@/services/userService";
import { PurchaseOrderFormSkeleton } from "@/components/purchaseOrders/PurchaseOrderSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { Ingredient, Supplier, Unit } from "@/types/ingredient";
import type { Wirehouse } from "@/types/wirehouse";
import type { User } from "@/types/user";
import type { CreatePOItemInput } from "@/types/purchaseOrder";

interface PurchaseOrderFormPageProps {
  onNavigate?: (path: string) => void;
}

interface DraftPOItemRow {
  key: string;
  ingredient_id: number;
  unit_id: number;
  qty: string;
  unit_price: string;
}

const createEmptyRow = (): DraftPOItemRow => ({
  key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  ingredient_id: 0,
  unit_id: 0,
  qty: "1",
  unit_price: "",
});

export const PurchaseOrderFormPage: React.FC<PurchaseOrderFormPageProps> = ({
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

  // Header states
  const [supplierId, setSupplierId] = useState<number>(0);
  const [warehouseId, setWarehouseId] = useState<number>(0);
  const [createdBy, setCreatedBy] = useState<number>(0);
  const [expectedDate, setExpectedDate] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  // Items state
  const [items, setItems] = useState<DraftPOItemRow[]>([createEmptyRow()]);

  // Master reference lists
  const [suppliersList, setSuppliersList] = useState<Supplier[]>([]);
  const [warehousesList, setWarehousesList] = useState<Wirehouse[]>([]);
  const [ingredientsList, setIngredientsList] = useState<Ingredient[]>([]);
  const [unitsList, setUnitsList] = useState<Unit[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const loadMasterOptions = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);
    try {
      const [supRes, whRes, ingRes, unitRes, userRes] = await Promise.all([
        ingredientService.getSuppliers(),
        wirehouseService.getAll(),
        ingredientService.getAll(),
        ingredientService.getUnits(),
        userService.getAll(),
      ]);

      if (!supRes.isLive && !whRes.isLive && !ingRes.isLive) {
        setIsServerDown(true);
        return;
      }

      setSuppliersList(supRes.data);
      setWarehousesList(whRes.data);
      setIngredientsList(ingRes.data);
      setUnitsList(unitRes.data);
      setUsersList(userRes.data);

      const firstActiveUser =
        userRes.data.find((u) => u.is_active) ?? userRes.data[0];
      if (firstActiveUser) {
        setCreatedBy(firstActiveUser.id_user);
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadMasterOptions();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadMasterOptions]);

  const selectedWarehouse = useMemo(
    () => warehousesList.find((w) => w.id_wirehouse === warehouseId),
    [warehousesList, warehouseId],
  );

  const handleAddRow = () => {
    setItems((prev) => [...prev, createEmptyRow()]);
  };

  const handleRemoveRow = (key: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((row) => row.key !== key));
  };

  const handleIngredientChange = (key: string, ingredientId: number) => {
    const ing = ingredientsList.find((i) => i.id_ingredient === ingredientId);
    setItems((prev) =>
      prev.map((row) =>
        row.key === key
          ? {
              ...row,
              ingredient_id: ingredientId,
              unit_id: row.unit_id > 0 ? row.unit_id : (ing?.unit_id ?? 0),
              unit_price:
                row.unit_price !== ""
                  ? row.unit_price
                  : ing && ing.cost_price > 0
                    ? String(ing.cost_price)
                    : "",
            }
          : row,
      ),
    );
    if (errors.items) {
      setErrors((prev) => ({ ...prev, items: "" }));
    }
  };

  const handleRowFieldChange = (
    key: string,
    field: "unit_id" | "qty" | "unit_price",
    value: number | string,
  ) => {
    setItems((prev) =>
      prev.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    );
    if (errors.items) {
      setErrors((prev) => ({ ...prev, items: "" }));
    }
  };

  const grandTotal = useMemo(() => {
    return items.reduce((sum, row) => {
      const q = parseFloat(row.qty) || 0;
      const p = parseFloat(row.unit_price) || 0;
      return sum + q * p;
    }, 0);
  }, [items]);

  const formatCurrency = useCallback(
    (amount: number) =>
      new Intl.NumberFormat(currentLanguage === "id" ? "id-ID" : "en-US", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
      }).format(amount),
    [currentLanguage],
  );

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!supplierId || supplierId < 1) {
      nextErrors.supplier_id = t.purchaseOrders.valSupplierRequired;
    }
    if (!warehouseId || warehouseId < 1) {
      nextErrors.warehouse_id = t.purchaseOrders.valWarehouseRequired;
    }
    if (!createdBy || createdBy < 1) {
      nextErrors.created_by = t.purchaseOrders.valUserRequired;
    }
    if (items.length === 0) {
      nextErrors.items = t.purchaseOrders.valItemsRequired;
    } else {
      const hasInvalid = items.some((row) => {
        const q = parseFloat(row.qty);
        const p = parseFloat(row.unit_price);
        return (
          row.ingredient_id < 1 ||
          row.unit_id < 1 ||
          Number.isNaN(q) ||
          q < 1 ||
          Number.isNaN(p) ||
          p <= 0
        );
      });
      if (hasInvalid) {
        nextErrors.items = t.purchaseOrders.valItemInvalid;
      }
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
      const poItems: CreatePOItemInput[] = items.map((row) => ({
        ingredient_id: row.ingredient_id,
        unit_id: row.unit_id,
        qty: Math.max(1, Math.floor(Number(row.qty))),
        unit_price: parseFloat(row.unit_price),
      }));

      const created = await purchaseOrderService.create({
        supplier_id: supplierId,
        warehouse_id: warehouseId,
        created_by: createdBy,
        expected_date: expectedDate || undefined,
        notes: notes.trim(),
        items: poItems,
      });

      if (created?.id_purchase) {
        handleNavigate(
          `/purchasing/purchase-orders/detail/${created.id_purchase}`,
        );
      } else {
        handleNavigate("/purchasing/purchase-orders");
      }
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : t.purchaseOrders.toastError,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <PurchaseOrderFormSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadMasterOptions} />;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 animate-in fade-in duration-300">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <button
          type="button"
          onClick={() => handleNavigate("/purchasing/purchase-orders")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.common.purchasing}
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => handleNavigate("/purchasing/purchase-orders")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.purchaseOrders.title}
        </button>
        <span>/</span>
        <span className="font-semibold text-foreground">
          {t.purchaseOrders.formCreateTitle}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.purchaseOrders.formCreateTitle}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {t.purchaseOrders.formCreateSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleNavigate("/purchasing/purchase-orders")}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all self-start sm:self-auto cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          <span>{t.purchaseOrders.btnBack}</span>
        </button>
      </div>

      {serverError && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Header Info */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-5 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 pb-2.5">
            {t.purchaseOrders.sectionHeaderInfo}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Supplier */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.purchaseOrders.labelSupplier}{" "}
                <span className="text-destructive">*</span>
              </label>
              <select
                value={supplierId}
                onChange={(e) => {
                  setSupplierId(Number(e.target.value));
                  if (errors.supplier_id) {
                    setErrors((prev) => ({ ...prev, supplier_id: "" }));
                  }
                }}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value={0}>{t.purchaseOrders.placeholderSupplier}</option>
                {suppliersList.map((s) => (
                  <option key={s.id_supplier} value={s.id_supplier}>
                    {s.supplier_name} ({s.supplier_code})
                  </option>
                ))}
              </select>
              {errors.supplier_id && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.supplier_id}
                </p>
              )}
            </div>

            {/* Warehouse */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.purchaseOrders.labelWarehouse}{" "}
                <span className="text-destructive">*</span>
              </label>
              <select
                value={warehouseId}
                onChange={(e) => {
                  setWarehouseId(Number(e.target.value));
                  if (errors.warehouse_id) {
                    setErrors((prev) => ({ ...prev, warehouse_id: "" }));
                  }
                }}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value={0}>
                  {t.purchaseOrders.placeholderWarehouse}
                </option>
                {warehousesList.map((w) => (
                  <option key={w.id_wirehouse} value={w.id_wirehouse}>
                    {w.wirehouse_name} ({w.wirehouse_code})
                  </option>
                ))}
              </select>
              {selectedWarehouse?.Outlet && (
                <p className="text-[11px] text-muted-foreground">
                  {t.purchaseOrders.autoOutletHint}{" "}
                  <span className="font-semibold text-foreground">
                    {selectedWarehouse.Outlet.outlet_name}
                  </span>
                </p>
              )}
              {errors.warehouse_id && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.warehouse_id}
                </p>
              )}
            </div>

            {/* Created By */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.purchaseOrders.labelCreatedBy}{" "}
                <span className="text-destructive">*</span>
              </label>
              <select
                value={createdBy}
                onChange={(e) => {
                  setCreatedBy(Number(e.target.value));
                  if (errors.created_by) {
                    setErrors((prev) => ({ ...prev, created_by: "" }));
                  }
                }}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value={0}>
                  {t.purchaseOrders.placeholderCreatedBy}
                </option>
                {usersList.map((u) => (
                  <option key={u.id_user} value={u.id_user}>
                    {u.name} (@{u.username})
                  </option>
                ))}
              </select>
              {errors.created_by && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.created_by}
                </p>
              )}
            </div>

            {/* Expected Date */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.purchaseOrders.labelExpectedDate}
              </label>
              <input
                type="datetime-local"
                value={expectedDate}
                onChange={(e) => setExpectedDate(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              />
            </div>

            {/* Notes */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.purchaseOrders.labelNotes}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.purchaseOrders.placeholderNotes}
                className="w-full h-10 px-3.5 rounded-xl border border-border/80 bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Items Builder */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border/50 pb-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t.purchaseOrders.sectionItems} ({items.length})
            </h2>

            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-primary/30 bg-primary/10 text-primary hover:bg-primary/15 text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.purchaseOrders.addItemRow}</span>
            </button>
          </div>

          {errors.items && (
            <p className="text-xs text-destructive font-medium">
              {errors.items}
            </p>
          )}

          <div className="space-y-3">
            {items.map((row) => {
              const rowQty = parseFloat(row.qty) || 0;
              const rowPrice = parseFloat(row.unit_price) || 0;
              const rowSubtotal = rowQty * rowPrice;

              return (
                <div
                  key={row.key}
                  className="p-3.5 rounded-xl border border-border/70 bg-muted/20 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
                >
                  <div className="md:col-span-4 space-y-1">
                    <label className="text-[11px] font-semibold text-muted-foreground">
                      {t.purchaseOrders.labelIngredient}
                    </label>
                    <select
                      value={row.ingredient_id}
                      onChange={(e) =>
                        handleIngredientChange(row.key, Number(e.target.value))
                      }
                      className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground"
                    >
                      <option value={0}>
                        {t.purchaseOrders.placeholderIngredient}
                      </option>
                      {ingredientsList.map((ing) => (
                        <option
                          key={ing.id_ingredient}
                          value={ing.id_ingredient}
                        >
                          {ing.ingre_name} ({ing.ingre_code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[11px] font-semibold text-muted-foreground">
                      {t.purchaseOrders.labelUnit}
                    </label>
                    <select
                      value={row.unit_id}
                      onChange={(e) =>
                        handleRowFieldChange(
                          row.key,
                          "unit_id",
                          Number(e.target.value),
                        )
                      }
                      className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground"
                    >
                      <option value={0}>
                        {t.purchaseOrders.placeholderUnit}
                      </option>
                      {unitsList.map((u) => (
                        <option key={u.id_unit} value={u.id_unit}>
                          {u.unit_name} ({u.short_name || u.unit_code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[11px] font-semibold text-muted-foreground">
                      {t.purchaseOrders.labelQty}
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={row.qty}
                      onChange={(e) =>
                        handleRowFieldChange(row.key, "qty", e.target.value)
                      }
                      className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs font-mono text-foreground"
                    />
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[11px] font-semibold text-muted-foreground">
                      {t.purchaseOrders.labelUnitPrice}
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={row.unit_price}
                      onChange={(e) =>
                        handleRowFieldChange(
                          row.key,
                          "unit_price",
                          e.target.value,
                        )
                      }
                      placeholder="10000"
                      className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs font-mono text-foreground"
                    />
                  </div>

                  <div className="md:col-span-2 flex items-center justify-between gap-2">
                    <div className="text-xs">
                      <span className="text-[10px] text-muted-foreground block">
                        {t.purchaseOrders.labelSubtotal}
                      </span>
                      <span className="font-bold text-foreground">
                        {formatCurrency(rowSubtotal)}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={items.length <= 1}
                      onClick={() => handleRemoveRow(row.key)}
                      className="p-2 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Hapus baris"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-border/50 flex items-center justify-between text-sm">
            <span className="font-semibold text-muted-foreground">
              {t.purchaseOrders.grandTotalLabel}
            </span>
            <span className="text-lg font-bold text-primary">
              {formatCurrency(grandTotal)}
            </span>
          </div>
        </div>

        {/* Form Footer */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => handleNavigate("/purchasing/purchase-orders")}
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl border border-border/80 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer disabled:opacity-50"
          >
            {t.purchaseOrders.btnCancel}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {isSubmitting
                ? t.purchaseOrders.btnSaving
                : t.purchaseOrders.btnSubmitCreate}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
