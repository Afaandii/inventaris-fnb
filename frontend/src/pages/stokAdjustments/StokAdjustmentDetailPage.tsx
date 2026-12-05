import React, { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  SlidersHorizontal,
  Warehouse,
  FileText,
  AlertCircle,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { stokAdjustmentService } from "@/services/stokAdjustmentService";
import { StokAdjustmentDetailSkeleton } from "@/components/stokAdjustments/StokAdjustmentSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { StokAdjustment } from "@/types/stokAdjustment";
import { formatMovementDateTime } from "@/utils/stokMovementHelpers";
import {
  formatAdjustmentDiff,
  getAdjustmentBadgeClass,
  getAdjustmentDirection,
} from "@/utils/stokAdjustmentHelpers";

interface StokAdjustmentDetailPageProps {
  stokAdjustmentId?: number;
  onNavigate?: (path: string) => void;
}

export const StokAdjustmentDetailPage: React.FC<
  StokAdjustmentDetailPageProps
> = ({ stokAdjustmentId, onNavigate }) => {
  const { t, currentLanguage } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const effectiveId = stokAdjustmentId ?? (id ? Number(id) : undefined);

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

  const [adjustment, setAdjustment] = useState<StokAdjustment | null>(null);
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
      const res = await stokAdjustmentService.getById(effectiveId);
      if (!res.isLive) {
        setIsServerDown(true);
        return;
      }
      if (res.notFound || !res.data) {
        setNotFound(true);
        return;
      }
      setAdjustment(res.data);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [effectiveId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12 animate-in fade-in duration-300">
        <StokAdjustmentDetailSkeleton />
      </div>
    );
  }

  if (isServerDown) {
    return <Server502 onRetry={loadDetail} />;
  }

  if (notFound || !adjustment) {
    return (
      <div className="p-8 rounded-2xl border border-border/70 bg-card/80 text-center space-y-4 max-w-lg mx-auto mt-10">
        <div className="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-foreground">
            {t.stokAdjustments.notFoundTitle}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t.stokAdjustments.notFoundDesc}
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleNavigate("/inventory/stok-adjustments")}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.stokAdjustments.btnBack}</span>
        </button>
      </div>
    );
  }

  const direction = getAdjustmentDirection(adjustment.qty);
  const diffText = formatAdjustmentDiff(adjustment.qty, currentLanguage);
  const unitLabel =
    adjustment.Unit?.short_name || adjustment.Unit?.unit_code || "";

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      <div className="space-y-1">
        <button
          type="button"
          onClick={() => handleNavigate("/inventory/stok-adjustments")}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.stokAdjustments.btnBack}</span>
        </button>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.stokAdjustments.detailTitle}
          </h1>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums border ${getAdjustmentBadgeClass(
              direction,
            )}`}
          >
            {diffText} {unitLabel}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground">
          {t.stokAdjustments.detailSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl border border-border/70 bg-card/80 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-foreground">
              {t.stokAdjustments.cardAdjustmentInfo}
            </h2>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokAdjustments.labelAdjustmentId}
              </span>
              <span className="font-mono font-semibold text-foreground">
                #{adjustment.id_stok_adjustment}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokAdjustments.labelAdjustmentDate}
              </span>
              <span className="font-medium text-foreground">
                {formatMovementDateTime(
                  adjustment.adjustment_date,
                  currentLanguage,
                )}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground">
                {t.stokAdjustments.labelDiffQty}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full font-bold tabular-nums border ${getAdjustmentBadgeClass(
                  direction,
                )}`}
              >
                {diffText} {unitLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-border/70 bg-card/80 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Warehouse className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-foreground">
              {t.stokAdjustments.cardIngredientWarehouse}
            </h2>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokAdjustments.colIngredient}
              </span>
              <span className="font-semibold text-foreground text-right">
                {adjustment.Ingredient?.ingre_name ||
                  `#${adjustment.ingredient_id}`}
                {adjustment.Ingredient?.ingre_code
                  ? ` (${adjustment.Ingredient.ingre_code})`
                  : ""}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokAdjustments.filterWarehouse}
              </span>
              <span className="font-semibold text-foreground text-right">
                {adjustment.Wirehouse?.wirehouse_name ||
                  `#${adjustment.wirehouse_id}`}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground">
                {t.stokAdjustments.labelOutlet}
              </span>
              <span className="font-medium text-foreground">
                {adjustment.Outlet?.outlet_name || `#${adjustment.outlet_id}`}
              </span>
            </div>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-border/70 bg-card/80 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-foreground">
              {t.stokAdjustments.cardReasonUser}
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.stokAdjustments.colUser}
              </span>
              <span className="font-semibold text-foreground">
                {adjustment.Users?.name || `User #${adjustment.created_by}`}
              </span>
            </div>
            <div className="space-y-1">
              <span className="text-muted-foreground block">
                {t.stokAdjustments.colReason}
              </span>
              <p className="p-3 rounded-xl bg-muted/30 border border-border/50 text-foreground whitespace-pre-wrap">
                {adjustment.reason}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
