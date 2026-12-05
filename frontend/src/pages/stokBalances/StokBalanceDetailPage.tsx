import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  ArrowLeft,
  Boxes,
  Warehouse,
  CalendarClock,
  Lock,
  History,
  AlertCircle,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { stokBalanceService } from "@/services/stokBalanceService";
import { ingredientService } from "@/services/ingredientService";
import { StokBalanceDetailSkeleton } from "@/components/stokBalances/StokBalanceSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { StokBalance, StokMovementBrief } from "@/types/stokBalance";
import type { Unit } from "@/types/ingredient";
import {
  formatShortDate,
  getExpiryMeta,
  getStockLevelStatus,
} from "@/utils/stokBalanceHelpers";

interface StokBalanceDetailPageProps {
  stokBalanceId?: number;
  onNavigate?: (path: string) => void;
}

export const StokBalanceDetailPage: React.FC<StokBalanceDetailPageProps> = ({
  stokBalanceId,
  onNavigate,
}) => {
  const { t, currentLanguage } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const effectiveId = stokBalanceId ?? (id ? Number(id) : undefined);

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

  const [balance, setBalance] = useState<StokBalance | null>(null);
  const [movements, setMovements] = useState<StokMovementBrief[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!effectiveId) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setIsServerDown(false);
    setNotFound(false);

    try {
      const [balRes, unitRes] = await Promise.all([
        stokBalanceService.getById(effectiveId),
        ingredientService.getUnits(),
      ]);

      if (!balRes.isLive) {
        setIsServerDown(true);
        return;
      }

      if (balRes.notFound || !balRes.data) {
        setNotFound(true);
        return;
      }

      setBalance(balRes.data);
      if (unitRes.isLive && unitRes.data.length > 0) {
        setUnits(unitRes.data);
      }

      const movRes = await stokBalanceService.getMovementsByScope(
        balRes.data.wirehouse_id,
        balRes.data.ingredient_id,
      );
      if (movRes.isLive) {
        setMovements(movRes.data);
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [effectiveId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const unitLabel = useMemo(() => {
    if (!balance?.Ingredient?.unit_id) return "";
    const found = units.find((u) => u.id_unit === balance.Ingredient?.unit_id);
    return found ? found.short_name || found.unit_code : "";
  }, [balance, units]);

  const formatCurrency = useCallback(
    (val: number) =>
      new Intl.NumberFormat(currentLanguage === "id" ? "id-ID" : "en-US", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
      }).format(val),
    [currentLanguage],
  );

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12 animate-in fade-in duration-300">
        <StokBalanceDetailSkeleton />
      </div>
    );
  }

  if (isServerDown) {
    return <Server502 onRetry={loadDetail} />;
  }

  if (notFound || !balance) {
    return (
      <div className="p-8 rounded-2xl border border-border/70 bg-card/80 text-center space-y-4 max-w-lg mx-auto mt-10">
        <div className="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-foreground">
            {t.stokBalances.notFoundTitle}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t.stokBalances.notFoundDesc}
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleNavigate("/inventory/stok-balances")}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.stokBalances.btnBack}</span>
        </button>
      </div>
    );
  }

  const expiryMeta = getExpiryMeta(balance.expire_date);
  const stockLevel = getStockLevelStatus(balance);
  const totalPhysical = balance.available_qty + balance.reserved_qty;
  const avgCost = Number(balance.Ingredient?.average_cost ?? 0);
  const estimatedValue = balance.available_qty * avgCost;

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => handleNavigate("/inventory/stok-balances")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.stokBalances.btnBack}</span>
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.stokBalances.detailTitle}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {t.stokBalances.detailSubtitle}
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Batch & Qty Card */}
        <div className="p-5 rounded-2xl border border-border/70 bg-card/80 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Boxes className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-foreground">
              {t.stokBalances.cardBatchSummary}
            </h2>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokBalances.labelBatchNo}
              </span>
              <span className="font-mono font-semibold text-foreground">
                {balance.batch_no || t.stokBalances.nonBatch}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokBalances.labelAvailableQty}
              </span>
              <span
                className={`font-bold tabular-nums ${
                  stockLevel === "empty"
                    ? "text-destructive"
                    : stockLevel === "low"
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {balance.available_qty} {unitLabel}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokBalances.labelReservedQty}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                <Lock className="w-3 h-3" />
                {balance.reserved_qty} {unitLabel}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground">
                {t.stokBalances.labelTotalPhysical}
              </span>
              <span className="font-bold text-foreground tabular-nums">
                {totalPhysical} {unitLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Ingredient & Warehouse Info Card */}
        <div className="p-5 rounded-2xl border border-border/70 bg-card/80 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Warehouse className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-foreground">
              {t.stokBalances.cardIngredientInfo} & {t.stokBalances.cardWarehouseInfo}
            </h2>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokBalances.colIngredient}
              </span>
              <span className="font-semibold text-foreground text-right">
                {balance.Ingredient?.ingre_name || `#${balance.ingredient_id}`}
                {balance.Ingredient?.ingre_code
                  ? ` (${balance.Ingredient.ingre_code})`
                  : ""}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokBalances.colWarehouse}
              </span>
              <span className="font-semibold text-foreground text-right">
                {balance.Wirehouse?.wirehouse_name || `#${balance.wirehouse_id}`}
                {balance.Wirehouse?.type ? ` (${balance.Wirehouse.type})` : ""}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokBalances.labelMinStok} / {t.stokBalances.labelMaxStok}
              </span>
              <span className="font-medium text-foreground tabular-nums">
                {String(balance.Ingredient?.min_stok ?? 0)} /{" "}
                {balance.Ingredient?.max_stok ?? "—"} {unitLabel}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground">
                {t.stokBalances.labelPerishable}
              </span>
              <span className="font-medium text-foreground">
                {balance.Ingredient?.is_perishable
                  ? t.stokBalances.yes
                  : t.stokBalances.no}
              </span>
            </div>
          </div>
        </div>

        {/* Valuation & FEFO Card */}
        <div className="p-5 rounded-2xl border border-border/70 bg-card/80 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CalendarClock className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-foreground">
              {t.stokBalances.cardValuation}
            </h2>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokBalances.labelExpireDate}
              </span>
              <span className="font-semibold text-foreground">
                {balance.expire_date
                  ? formatShortDate(balance.expire_date, currentLanguage)
                  : t.stokBalances.noExpiry}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">Status FEFO</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  expiryMeta.status === "expired"
                    ? "bg-destructive/10 text-destructive"
                    : expiryMeta.status === "expiring_soon"
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                      : expiryMeta.status === "valid"
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "bg-muted text-muted-foreground"
                }`}
              >
                {expiryMeta.status === "expired"
                  ? t.stokBalances.expiryExpired
                  : expiryMeta.status === "expiring_soon"
                    ? t.stokBalances.expirySoon
                    : expiryMeta.status === "valid"
                      ? t.stokBalances.expirySafe
                      : t.stokBalances.noExpiry}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokBalances.labelAvgCost}
              </span>
              <span className="font-medium text-foreground tabular-nums">
                {formatCurrency(avgCost)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground">
                {t.stokBalances.labelEstValue}
              </span>
              <span className="font-bold text-foreground tabular-nums">
                {formatCurrency(estimatedValue)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Movements Audit Log */}
      <div className="rounded-2xl border border-border/70 bg-card/80 overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-border/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center text-foreground">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">
                {t.stokBalances.cardMovements}
              </h2>
              <p className="text-xs text-muted-foreground">
                {t.stokBalances.cardMovementsDesc}
              </p>
            </div>
          </div>
        </div>

        {movements.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            {t.stokBalances.movEmpty}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-muted-foreground border-b border-border/60">
                <tr>
                  <th className="py-3 px-4 font-semibold">
                    {t.stokBalances.movColDate}
                  </th>
                  <th className="py-3 px-4 font-semibold">
                    {t.stokBalances.movColType}
                  </th>
                  <th className="py-3 px-4 font-semibold">
                    {t.stokBalances.movColRef}
                  </th>
                  <th className="py-3 px-4 font-semibold">
                    {t.stokBalances.movColRoute}
                  </th>
                  <th className="py-3 px-4 font-semibold text-right">
                    {t.stokBalances.movColQty}
                  </th>
                  <th className="py-3 px-4 font-semibold">
                    {t.stokBalances.movColUser}
                  </th>
                  <th className="py-3 px-4 font-semibold">
                    {t.stokBalances.movColRemarks}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {movements.slice(0, 20).map((mov) => (
                  <tr key={mov.id_stok_movement} className="hover:bg-muted/20">
                    <td className="py-3 px-4 whitespace-nowrap text-muted-foreground">
                      {formatShortDate(mov.movement_date, currentLanguage)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-muted text-foreground">
                        {mov.movement_type}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      {mov.reference_type}
                      {mov.reference_id ? ` #${mov.reference_id}` : ""}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {mov.WarehousesFrom?.wirehouse_name || "—"} →{" "}
                      {mov.WarehousesTo?.wirehouse_name || "—"}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">
                      {String(mov.qty)} {unitLabel}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {mov.CreateBy?.name || `#${mov.created_by}`}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground max-w-xs truncate">
                      {mov.remarks || mov.notes || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
