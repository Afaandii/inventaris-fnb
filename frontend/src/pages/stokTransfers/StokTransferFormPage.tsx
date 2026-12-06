import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  Info,
  Warehouse,
  UserCheck,
  Plus,
  Trash2,
  AlertCircle,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { stokTransferService } from "@/services/stokTransferService";
import { stokBalanceService } from "@/services/stokBalanceService";
import { wirehouseService } from "@/services/wirehouseService";
import { ingredientService } from "@/services/ingredientService";
import { userService } from "@/services/userService";
import { StokTransferFormSkeleton } from "@/components/stokTransfers/StokTransferSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { Wirehouse } from "@/types/wirehouse";
import type { Ingredient, Unit } from "@/types/ingredient";
import type { User } from "@/types/user";

interface TransferRow {
  rowKey: number;
  ingredient_id: number;
  unit_id: number;
  qty: string;
  remarks: string;
}

interface StokTransferFormPageProps {
  onNavigate?: (path: string) => void;
}

export const StokTransferFormPage: React.FC<StokTransferFormPageProps> = ({
  onNavigate,
}) => {
  const { t, currentLanguage } = useTranslation();
  const navigate = useNavigate();

  const handleNavigate = useCallback(
    (path: string, state?: unknown) => {
      if (state) {
        navigate(path, { state });
      } else if (onNavigate) {
        onNavigate(path);
      } else {
        navigate(path);
      }
    },
    [onNavigate, navigate],
  );

  const [wirehouses, setWirehouses] = useState<Wirehouse[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  const [warehouseFrom, setWarehouseFrom] = useState<number>(0);
  const [warehouseTo, setWarehouseTo] = useState<number>(0);
  const [createdBy, setCreatedBy] = useState<number>(0);
  const [notes, setNotes] = useState<string>("");

  const [sourceStockMap, setSourceStockMap] = useState<Map<number, number>>(
    new Map(),
  );
  const [rows, setRows] = useState<TransferRow[]>([
    { rowKey: 1, ingredient_id: 0, unit_id: 0, qty: "", remarks: "" },
  ]);

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadMasterOptions = useCallback(async () => {
    setIsLoadingOptions(true);
    setIsServerDown(false);
    try {
      const [whRes, ingRes, unitRes, userRes] = await Promise.all([
        wirehouseService.getAll(),
        ingredientService.getAll(),
        ingredientService.getUnits(),
        userService.getAll(),
      ]);

      if (!whRes.isLive && !ingRes.isLive) {
        setIsServerDown(true);
        return;
      }

      setWirehouses(whRes.data);
      setIngredients(ingRes.data);
      setUnits(unitRes.data);
      setUsers(userRes.data);

      const firstActive = userRes.data.find((u) => u.is_active) ?? userRes.data[0];
      if (firstActive) setCreatedBy(firstActive.id_user);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoadingOptions(false);
    }
  }, []);

  useEffect(() => {
    loadMasterOptions();
  }, [loadMasterOptions]);

  // Load source warehouse available stock map when warehouseFrom changes
  useEffect(() => {
    let active = true;
    const loadSourceBalances = async () => {
      if (warehouseFrom <= 0) {
        setSourceStockMap(new Map());
        return;
      }
      const res = await stokBalanceService.getAll({ wirehouse_id: warehouseFrom });
      if (!active || !res.isLive) return;

      const map = new Map<number, number>();
      res.data.forEach((b) => {
        const prev = map.get(b.ingredient_id) ?? 0;
        map.set(b.ingredient_id, prev + (Number(b.available_qty) || 0));
      });
      setSourceStockMap(map);
    };

    loadSourceBalances();
    return () => {
      active = false;
    };
  }, [warehouseFrom]);

  const unitMap = useMemo(() => {
    const map = new Map<number, Unit>();
    units.forEach((u) => map.set(u.id_unit, u));
    return map;
  }, [units]);

  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      {
        rowKey: Date.now() + Math.random(),
        ingredient_id: 0,
        unit_id: 0,
        qty: "",
        remarks: "",
      },
    ]);
  };

  const handleRemoveRow = (rowKey: number) => {
    setRows((prev) =>
      prev.length > 1 ? prev.filter((r) => r.rowKey !== rowKey) : prev,
    );
  };

  const handleRowIngredientChange = (rowKey: number, ingId: number) => {
    const ing = ingredients.find((i) => i.id_ingredient === ingId);
    setRows((prev) =>
      prev.map((r) =>
        r.rowKey === rowKey
          ? { ...r, ingredient_id: ingId, unit_id: ing ? ing.unit_id : 0 }
          : r,
      ),
    );
  };

  const handleRowFieldChange = (
    rowKey: number,
    field: "qty" | "remarks",
    value: string,
  ) => {
    setRows((prev) =>
      prev.map((r) => (r.rowKey === rowKey ? { ...r, [field]: value } : r)),
    );
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (warehouseFrom <= 0) {
      errs.warehouseFrom = t.stokTransfers.valWarehouseFromRequired;
    }
    if (warehouseTo <= 0) {
      errs.warehouseTo = t.stokTransfers.valWarehouseToRequired;
    } else if (warehouseFrom > 0 && warehouseFrom === warehouseTo) {
      errs.warehouseTo = t.stokTransfers.valWarehouseSame;
    }
    if (createdBy <= 0) {
      errs.createdBy = t.stokTransfers.valUserRequired;
    }
    if (rows.length === 0) {
      errs.items = t.stokTransfers.valItemsRequired;
    }

    // Track cumulative qty per ingredient to check against sourceStockMap
    const cumulativeByIng = new Map<number, number>();
    rows.forEach((row) => {
      if (row.ingredient_id <= 0) {
        errs[`row_ing_${row.rowKey}`] = t.stokTransfers.valItemIngredient;
        return;
      }
      const numQty = Number(row.qty);
      if (!row.qty || !Number.isInteger(numQty) || numQty < 1) {
        errs[`row_qty_${row.rowKey}`] = t.stokTransfers.valItemQtyMin;
        return;
      }
      const totalForIng = (cumulativeByIng.get(row.ingredient_id) ?? 0) + numQty;
      cumulativeByIng.set(row.ingredient_id, totalForIng);

      if (warehouseFrom > 0) {
        const available = sourceStockMap.get(row.ingredient_id) ?? 0;
        if (totalForIng > available) {
          errs[`row_qty_${row.rowKey}`] = t.stokTransfers.valItemExceedsStock;
        }
      }
    });

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await stokTransferService.create({
        warehouse_from: warehouseFrom,
        warehouse_to: warehouseTo,
        created_by: createdBy,
        notes,
        items: rows.map((r) => ({
          ingredient_id: r.ingredient_id,
          unit_id: r.unit_id,
          qty: Math.round(Number(r.qty)),
          remarks: r.remarks,
        })),
      });

      handleNavigate("/inventory/stok-transfers", {
        toast: t.stokTransfers.toastCreateSuccess,
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : t.users.toastErrorNetwork,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingOptions) {
    return (
      <div className="space-y-6 pb-12 animate-in fade-in duration-300">
        <StokTransferFormSkeleton />
      </div>
    );
  }

  if (isServerDown) {
    return <Server502 onRetry={loadMasterOptions} />;
  }

  return (
    <div className="space-y-6 pb-12 max-w-4xl animate-in fade-in duration-300">
      {/* Header */}
      <div className="space-y-1">
        <button
          type="button"
          onClick={() => handleNavigate("/inventory/stok-transfers")}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.stokTransfers.btnBack}</span>
        </button>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {t.stokTransfers.formTitle}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          {t.stokTransfers.formSubtitle}
        </p>
      </div>

      {/* Info Banner */}
      <div className="flex items-start gap-3 p-4 rounded-2xl border border-blue-500/30 bg-blue-500/10 text-blue-800 dark:text-blue-300 text-xs">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold">{t.stokTransfers.formInfoTitle}</p>
          <p className="opacity-90">{t.stokTransfers.formInfoDesc}</p>
        </div>
      </div>

      {submitError && (
        <div className="flex items-start gap-3 p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="font-medium">{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Header Card */}
        <div className="p-5 sm:p-6 rounded-2xl border border-border/70 bg-card/80 space-y-4 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Warehouse className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.stokTransfers.labelWarehouseFrom}</span>
              </label>
              <select
                value={warehouseFrom}
                onChange={(e) => setWarehouseFrom(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value={0}>
                  {t.stokTransfers.placeholderWarehouseFrom}
                </option>
                {wirehouses.map((wh) => (
                  <option key={wh.id_wirehouse} value={wh.id_wirehouse}>
                    {wh.wirehouse_name} ({wh.wirehouse_code})
                  </option>
                ))}
              </select>
              {formErrors.warehouseFrom && (
                <p className="text-[11px] text-destructive">
                  {formErrors.warehouseFrom}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Warehouse className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.stokTransfers.labelWarehouseTo}</span>
              </label>
              <select
                value={warehouseTo}
                onChange={(e) => setWarehouseTo(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value={0}>
                  {t.stokTransfers.placeholderWarehouseTo}
                </option>
                {wirehouses
                  .filter((wh) => wh.id_wirehouse !== warehouseFrom)
                  .map((wh) => (
                    <option key={wh.id_wirehouse} value={wh.id_wirehouse}>
                      {wh.wirehouse_name} ({wh.wirehouse_code})
                    </option>
                  ))}
              </select>
              {formErrors.warehouseTo && (
                <p className="text-[11px] text-destructive">
                  {formErrors.warehouseTo}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <UserCheck className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.stokTransfers.labelUser}</span>
              </label>
              <select
                value={createdBy}
                onChange={(e) => setCreatedBy(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value={0}>{t.stokTransfers.placeholderUser}</option>
                {users.map((u) => (
                  <option key={u.id_user} value={u.id_user}>
                    {u.name} (@{u.username})
                  </option>
                ))}
              </select>
              {formErrors.createdBy && (
                <p className="text-[11px] text-destructive">
                  {formErrors.createdBy}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                {t.stokTransfers.labelNotes}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.stokTransfers.placeholderNotes}
                className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
          </div>
        </div>

        {/* Multi-Item Card */}
        <div className="p-5 sm:p-6 rounded-2xl border border-border/70 bg-card/80 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">
              {t.stokTransfers.itemsSectionTitle}
            </h2>
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border/70 bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.stokTransfers.addItemButton}</span>
            </button>
          </div>

          <div className="space-y-3">
            {rows.map((row) => {
              const available =
                warehouseFrom > 0 && row.ingredient_id > 0
                  ? sourceStockMap.get(row.ingredient_id) ?? 0
                  : null;
              const unitObj = row.unit_id ? unitMap.get(row.unit_id) : undefined;
              const unitLabel = unitObj?.short_name || unitObj?.unit_code || "";

              return (
                <div
                  key={row.rowKey}
                  className="p-3.5 rounded-xl border border-border/60 bg-muted/20 grid grid-cols-1 md:grid-cols-12 gap-3 items-start"
                >
                  <div className="md:col-span-5 space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground block">
                      {t.stokTransfers.colItemIngredient}
                    </label>
                    <select
                      value={row.ingredient_id}
                      onChange={(e) =>
                        handleRowIngredientChange(
                          row.rowKey,
                          Number(e.target.value),
                        )
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value={0}>
                        {t.stokTransfers.placeholderSelectIngredient}
                      </option>
                      {ingredients.map((ing) => (
                        <option key={ing.id_ingredient} value={ing.id_ingredient}>
                          {ing.ingre_name} ({ing.ingre_code})
                        </option>
                      ))}
                    </select>
                    {formErrors[`row_ing_${row.rowKey}`] && (
                      <p className="text-[11px] text-destructive">
                        {formErrors[`row_ing_${row.rowKey}`]}
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground block">
                      {t.stokTransfers.colItemAvailable}
                    </label>
                    <div className="h-9 px-2.5 rounded-lg border border-border/50 bg-muted/40 flex items-center text-xs font-semibold tabular-nums">
                      {available === null ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <span
                          className={
                            available > 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-destructive"
                          }
                        >
                          {available.toLocaleString(
                            currentLanguage === "id" ? "id-ID" : "en-US",
                          )}{" "}
                          {unitLabel}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground block">
                      {t.stokTransfers.colItemQty}{" "}
                      {unitLabel ? `(${unitLabel})` : ""}
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={row.qty}
                      onChange={(e) =>
                        handleRowFieldChange(row.rowKey, "qty", e.target.value)
                      }
                      placeholder="0"
                      className="w-full h-9 px-2.5 rounded-lg border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                    {formErrors[`row_qty_${row.rowKey}`] && (
                      <p className="text-[11px] text-destructive">
                        {formErrors[`row_qty_${row.rowKey}`]}
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground block">
                      {t.stokTransfers.colItemRemarks}
                    </label>
                    <input
                      type="text"
                      value={row.remarks}
                      onChange={(e) =>
                        handleRowFieldChange(
                          row.rowKey,
                          "remarks",
                          e.target.value,
                        )
                      }
                      placeholder={t.stokTransfers.placeholderItemRemarks}
                      className="w-full h-9 px-2.5 rounded-lg border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div className="md:col-span-1 flex md:justify-end md:pt-5">
                    <button
                      type="button"
                      disabled={rows.length <= 1}
                      onClick={() => handleRemoveRow(row.rowKey)}
                      className="flex items-center justify-center w-9 h-9 rounded-lg border border-border/70 bg-background hover:bg-destructive/10 text-muted-foreground hover:text-destructive disabled:opacity-30 transition-colors cursor-pointer"
                      aria-label="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border/60">
            <button
              type="button"
              onClick={() => handleNavigate("/inventory/stok-transfers")}
              className="px-4 py-2.5 rounded-xl border border-border/70 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
            >
              {t.stokTransfers.btnCancel}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>
                {isSubmitting
                  ? t.stokTransfers.btnSubmitting
                  : t.stokTransfers.btnSubmit}
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
