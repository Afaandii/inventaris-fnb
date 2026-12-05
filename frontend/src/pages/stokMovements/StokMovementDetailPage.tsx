import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  Warehouse,
  FileText,
  MessageSquareText,
  AlertCircle,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { stokMovementService } from "@/services/stokMovementService";
import { ingredientService } from "@/services/ingredientService";
import { StokMovementDetailSkeleton } from "@/components/stokMovements/StokMovementSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { StokMovement } from "@/types/stokMovement";
import type { Unit } from "@/types/ingredient";
import {
  formatMovementDateTime,
  formatWarehouseRoute,
  getMovementTypeBadgeClass,
  getReferenceTypeLabel,
  parseDecimal,
} from "@/utils/stokMovementHelpers";

interface StokMovementDetailPageProps {
  stokMovementId?: number;
  onNavigate?: (path: string) => void;
}

export const StokMovementDetailPage: React.FC<StokMovementDetailPageProps> = ({
  stokMovementId,
  onNavigate,
}) => {
  const { t, currentLanguage } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const effectiveId = stokMovementId ?? (id ? Number(id) : undefined);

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

  const [movement, setMovement] = useState<StokMovement | null>(null);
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
      const [movRes, unitRes] = await Promise.all([
        stokMovementService.getById(effectiveId),
        ingredientService.getUnits(),
      ]);

      if (!movRes.isLive) {
        setIsServerDown(true);
        return;
      }

      if (movRes.notFound || !movRes.data) {
        setNotFound(true);
        return;
      }

      setMovement(movRes.data);
      if (unitRes.isLive && unitRes.data.length > 0) {
        setUnits(unitRes.data);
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
    if (!movement?.Ingredient?.unit_id) return "";
    const found = units.find(
      (u) => u.id_unit === movement.Ingredient?.unit_id,
    );
    return found ? found.short_name || found.unit_code : "";
  }, [movement, units]);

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
        <StokMovementDetailSkeleton />
      </div>
    );
  }

  if (isServerDown) {
    return <Server502 onRetry={loadDetail} />;
  }

  if (notFound || !movement) {
    return (
      <div className="p-8 rounded-2xl border border-border/70 bg-card/80 text-center space-y-4 max-w-lg mx-auto mt-10">
        <div className="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-foreground">
            {t.stokMovements.notFoundTitle}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t.stokMovements.notFoundDesc}
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleNavigate("/inventory/stok-movements")}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.stokMovements.btnBack}</span>
        </button>
      </div>
    );
  }

  const qtyVal = parseDecimal(movement.qty);
  const unitCostVal = parseDecimal(movement.unit_cost);
  const totalValue = qtyVal * unitCostVal;
  const { fromLabel, toLabel } = formatWarehouseRoute(movement);

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Header */}
      <div className="space-y-1">
        <button
          type="button"
          onClick={() => handleNavigate("/inventory/stok-movements")}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.stokMovements.btnBack}</span>
        </button>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.stokMovements.detailTitle}
          </h1>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase border ${getMovementTypeBadgeClass(
              movement.movement_type,
            )}`}
          >
            {movement.movement_type}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground">
          {t.stokMovements.detailSubtitle}
        </p>
      </div>

      {/* 3 Info Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Mutation Summary */}
        <div className="p-5 rounded-2xl border border-border/70 bg-card/80 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-foreground">
              {t.stokMovements.cardMutationSummary}
            </h2>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokMovements.labelMovementId}
              </span>
              <span className="font-mono font-semibold text-foreground">
                #{movement.id_stok_movement}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokMovements.labelIngredient}
              </span>
              <span className="font-semibold text-foreground text-right">
                {movement.Ingredient?.ingre_name ||
                  `#${movement.ingredient_id}`}
                {movement.Ingredient?.ingre_code
                  ? ` (${movement.Ingredient.ingre_code})`
                  : ""}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokMovements.labelQty}
              </span>
              <span className="font-bold text-foreground tabular-nums">
                {qtyVal.toLocaleString(
                  currentLanguage === "id" ? "id-ID" : "en-US",
                )}{" "}
                {unitLabel}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokMovements.labelUnitCost}
              </span>
              <span className="font-medium text-foreground tabular-nums">
                {formatCurrency(unitCostVal)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground">
                {t.stokMovements.labelTotalValue}
              </span>
              <span className="font-bold text-foreground tabular-nums">
                {formatCurrency(totalValue)}
              </span>
            </div>
          </div>
        </div>

        {/* Warehouse Route */}
        <div className="p-5 rounded-2xl border border-border/70 bg-card/80 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Warehouse className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-foreground">
              {t.stokMovements.cardWarehouseRoute}
            </h2>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokMovements.labelWarehouseFrom}
              </span>
              <span className="font-semibold text-foreground text-right">
                {fromLabel}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokMovements.labelWarehouseTo}
              </span>
              <span className="font-semibold text-foreground text-right">
                {toLabel}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground">
                {t.stokMovements.labelMovementDate}
              </span>
              <span className="font-medium text-foreground">
                {formatMovementDateTime(
                  movement.movement_date,
                  currentLanguage,
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Document Reference & User */}
        <div className="p-5 rounded-2xl border border-border/70 bg-card/80 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-foreground">
              {t.stokMovements.cardDocumentRef}
            </h2>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokMovements.labelReferenceType}
              </span>
              <span className="font-semibold text-foreground">
                {getReferenceTypeLabel(movement.reference_type, currentLanguage)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokMovements.labelReferenceId}
              </span>
              <span className="font-mono font-semibold text-foreground">
                {movement.reference_id ? `#${movement.reference_id}` : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground">
                {t.stokMovements.labelCreatedBy}
              </span>
              <span className="font-semibold text-foreground">
                {movement.CreateBy?.name || `User #${movement.created_by}`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Remarks & Notes */}
      <div className="p-5 rounded-2xl border border-border/70 bg-card/80 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center text-foreground">
            <MessageSquareText className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-bold text-foreground">
            {t.stokMovements.cardNotesRemarks}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-muted/30 border border-border/50 space-y-1">
            <span className="font-semibold text-muted-foreground block">
              {t.stokMovements.labelRemarks}
            </span>
            <p className="text-foreground whitespace-pre-wrap">
              {movement.remarks || t.stokMovements.noRemarks}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-muted/30 border border-border/50 space-y-1">
            <span className="font-semibold text-muted-foreground block">
              {t.stokMovements.labelNotes}
            </span>
            <p className="text-foreground whitespace-pre-wrap">
              {movement.notes || t.stokMovements.noNotes}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
