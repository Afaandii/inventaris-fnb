import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  AlertTriangle,
  Warehouse,
  Boxes,
  UserCheck,
  Calculator,
  AlertCircle,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { stokAdjustmentService } from "@/services/stokAdjustmentService";
import { stokBalanceService } from "@/services/stokBalanceService";
import { wirehouseService } from "@/services/wirehouseService";
import { ingredientService } from "@/services/ingredientService";
import { userService } from "@/services/userService";
import { StokAdjustmentFormSkeleton } from "@/components/stokAdjustments/StokAdjustmentSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { Wirehouse } from "@/types/wirehouse";
import type { Ingredient, Unit } from "@/types/ingredient";
import type { User } from "@/types/user";

interface StokAdjustmentFormPageProps {
  onNavigate?: (path: string) => void;
}

export const StokAdjustmentFormPage: React.FC<StokAdjustmentFormPageProps> = ({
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

  const [warehouseId, setWarehouseId] = useState<number>(0);
  const [ingredientId, setIngredientId] = useState<number>(0);
  const [createdBy, setCreatedBy] = useState<number>(0);
  const [targetQty, setTargetQty] = useState<string>("");
  const [reason, setReason] = useState<string>("");

  const [systemQty, setSystemQty] = useState<number | null>(null);
  const [isLoadingSystemQty, setIsLoadingSystemQty] = useState(false);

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

      const firstActiveUser =
        userRes.data.find((u) => u.is_active) ?? userRes.data[0];
      if (firstActiveUser) {
        setCreatedBy(firstActiveUser.id_user);
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoadingOptions(false);
    }
  }, []);

  useEffect(() => {
    loadMasterOptions();
  }, [loadMasterOptions]);

  // Fetch current system stock for selected warehouse + ingredient
  useEffect(() => {
    let active = true;
    const fetchSystemStock = async () => {
      if (warehouseId <= 0 || ingredientId <= 0) {
        setSystemQty(null);
        return;
      }
      setIsLoadingSystemQty(true);
      const res = await stokBalanceService.getAll({
        wirehouse_id: warehouseId,
        ingredient_id: ingredientId,
      });
      if (!active) return;

      if (res.isLive) {
        const total = res.data.reduce(
          (sum, b) => sum + (Number(b.available_qty) || 0),
          0,
        );
        setSystemQty(total);
      } else {
        setSystemQty(null);
      }
      setIsLoadingSystemQty(false);
    };

    fetchSystemStock();
    return () => {
      active = false;
    };
  }, [warehouseId, ingredientId]);

  const selectedUnitLabel = useMemo(() => {
    const ing = ingredients.find((i) => i.id_ingredient === ingredientId);
    if (!ing) return "";
    const u = units.find((un) => un.id_unit === ing.unit_id);
    return u ? u.short_name || u.unit_code : "";
  }, [ingredients, ingredientId, units]);

  const estimatedDiff = useMemo(() => {
    if (systemQty === null || targetQty === "") return null;
    const parsed = Number(targetQty);
    if (!Number.isFinite(parsed)) return null;
    return Math.round(parsed) - systemQty;
  }, [systemQty, targetQty]);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (warehouseId <= 0) errs.warehouseId = t.stokAdjustments.valWarehouseRequired;
    if (ingredientId <= 0) errs.ingredientId = t.stokAdjustments.valIngredientRequired;
    if (createdBy <= 0) errs.createdBy = t.stokAdjustments.valUserRequired;

    const numQty = Number(targetQty);
    if (!targetQty || !Number.isInteger(numQty) || numQty < 1) {
      errs.qty = t.stokAdjustments.valQtyMin;
    }

    if (reason.trim().length < 3) {
      errs.reason = t.stokAdjustments.valReasonMin;
    }

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await stokAdjustmentService.create({
        warehouse_id: warehouseId,
        ingredient_id: ingredientId,
        created_by: createdBy,
        qty: Math.round(Number(targetQty)),
        reason: reason.trim(),
      });

      handleNavigate("/inventory/stok-adjustments", {
        toast: t.stokAdjustments.toastCreateSuccess,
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
        <StokAdjustmentFormSkeleton />
      </div>
    );
  }

  if (isServerDown) {
    return <Server502 onRetry={loadMasterOptions} />;
  }

  return (
    <div className="space-y-6 pb-12 max-w-3xl animate-in fade-in duration-300">
      {/* Header */}
      <div className="space-y-1">
        <button
          type="button"
          onClick={() => handleNavigate("/inventory/stok-adjustments")}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.stokAdjustments.btnBack}</span>
        </button>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {t.stokAdjustments.formTitle}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          {t.stokAdjustments.formSubtitle}
        </p>
      </div>

      {/* Warning Notice */}
      <div className="flex items-start gap-3 p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold">{t.stokAdjustments.formWarningTitle}</p>
          <p className="opacity-90">{t.stokAdjustments.formWarningDesc}</p>
        </div>
      </div>

      {submitError && (
        <div className="flex items-start gap-3 p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="font-medium">{submitError}</span>
        </div>
      )}

      {/* Form Card */}
      <form
        onSubmit={handleSubmit}
        className="p-5 sm:p-6 rounded-2xl border border-border/70 bg-card/80 space-y-5 shadow-xs"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Warehouse */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Warehouse className="w-3.5 h-3.5 text-muted-foreground" />
              <span>{t.stokAdjustments.labelWarehouse}</span>
            </label>
            <select
              value={warehouseId}
              onChange={(e) => setWarehouseId(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value={0}>{t.stokAdjustments.placeholderWarehouse}</option>
              {wirehouses.map((wh) => (
                <option key={wh.id_wirehouse} value={wh.id_wirehouse}>
                  {wh.wirehouse_name} ({wh.wirehouse_code})
                </option>
              ))}
            </select>
            {formErrors.warehouseId && (
              <p className="text-[11px] text-destructive">
                {formErrors.warehouseId}
              </p>
            )}
          </div>

          {/* Ingredient */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Boxes className="w-3.5 h-3.5 text-muted-foreground" />
              <span>{t.stokAdjustments.labelIngredient}</span>
            </label>
            <select
              value={ingredientId}
              onChange={(e) => setIngredientId(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value={0}>
                {t.stokAdjustments.placeholderIngredient}
              </option>
              {ingredients.map((ing) => (
                <option key={ing.id_ingredient} value={ing.id_ingredient}>
                  {ing.ingre_name} ({ing.ingre_code})
                </option>
              ))}
            </select>
            {formErrors.ingredientId && (
              <p className="text-[11px] text-destructive">
                {formErrors.ingredientId}
              </p>
            )}
          </div>
        </div>

        {/* Staff / Created By */}
        <div className="space-y-1.5">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <UserCheck className="w-3.5 h-3.5 text-muted-foreground" />
            <span>{t.stokAdjustments.labelUser}</span>
          </label>
          <select
            value={createdBy}
            onChange={(e) => setCreatedBy(Number(e.target.value))}
            className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          >
            <option value={0}>{t.stokAdjustments.placeholderUser}</option>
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

        {/* System Stock & Live Diff Preview */}
        {warehouseId > 0 && ingredientId > 0 && (
          <div className="p-4 rounded-xl border border-border/60 bg-muted/30 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-medium text-muted-foreground block">
                {t.stokAdjustments.labelSystemQty}
              </span>
              {isLoadingSystemQty ? (
                <span className="text-xs text-muted-foreground">
                  {t.stokAdjustments.loadingSystemQty}
                </span>
              ) : (
                <span className="text-lg font-bold text-foreground tabular-nums">
                  {systemQty !== null
                    ? `${systemQty.toLocaleString(
                        currentLanguage === "id" ? "id-ID" : "en-US",
                      )} ${selectedUnitLabel}`
                    : "—"}
                </span>
              )}
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                <Calculator className="w-3 h-3" />
                <span>{t.stokAdjustments.labelEstimatedDiff}</span>
              </span>
              {estimatedDiff === null ? (
                <span className="text-lg font-bold text-muted-foreground">
                  —
                </span>
              ) : (
                <span
                  className={`text-lg font-bold tabular-nums ${
                    estimatedDiff > 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : estimatedDiff < 0
                        ? "text-destructive"
                        : "text-muted-foreground"
                  }`}
                >
                  {estimatedDiff > 0 ? `+${estimatedDiff}` : estimatedDiff}{" "}
                  {selectedUnitLabel}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Target Qty */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground block">
            {t.stokAdjustments.labelTargetQty}{" "}
            {selectedUnitLabel ? `(${selectedUnitLabel})` : ""}
          </label>
          <input
            type="number"
            min={1}
            step={1}
            value={targetQty}
            onChange={(e) => setTargetQty(e.target.value)}
            placeholder="0"
            className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
          <p className="text-[11px] text-muted-foreground">
            {t.stokAdjustments.targetQtyHint}
          </p>
          {formErrors.qty && (
            <p className="text-[11px] text-destructive">{formErrors.qty}</p>
          )}
        </div>

        {/* Reason */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground block">
            {t.stokAdjustments.labelReason}
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t.stokAdjustments.placeholderReason}
            className="w-full p-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
          />
          {formErrors.reason && (
            <p className="text-[11px] text-destructive">{formErrors.reason}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border/60">
          <button
            type="button"
            onClick={() => handleNavigate("/inventory/stok-adjustments")}
            className="px-4 py-2.5 rounded-xl border border-border/70 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
          >
            {t.stokAdjustments.btnCancel}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-sm transition-all disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {isSubmitting
                ? t.stokAdjustments.btnSubmitting
                : t.stokAdjustments.btnSubmit}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
