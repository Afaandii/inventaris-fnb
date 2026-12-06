import React, { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  Trash2,
  Warehouse,
  FileText,
  AlertCircle,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { wasteService } from "@/services/wasteService";
import { WasteDetailSkeleton } from "@/components/wastes/WasteSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { Waste } from "@/types/waste";
import { formatMovementDateTime, parseDecimal } from "@/utils/stokMovementHelpers";
import { getWasteEstimatedLoss } from "@/utils/wasteHelpers";

interface WasteDetailPageProps {
  wasteId?: number;
  onNavigate?: (path: string) => void;
}

export const WasteDetailPage: React.FC<WasteDetailPageProps> = ({
  wasteId,
  onNavigate,
}) => {
  const { t, currentLanguage } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const effectiveId = wasteId ?? (id ? Number(id) : undefined);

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

  const [waste, setWaste] = useState<Waste | null>(null);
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
      const res = await wasteService.getById(effectiveId);
      if (!res.isLive) {
        setIsServerDown(true);
        return;
      }
      if (res.notFound || !res.data) {
        setNotFound(true);
        return;
      }
      setWaste(res.data);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [effectiveId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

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
        <WasteDetailSkeleton />
      </div>
    );
  }

  if (isServerDown) {
    return <Server502 onRetry={loadDetail} />;
  }

  if (notFound || !waste) {
    return (
      <div className="p-8 rounded-2xl border border-border/70 bg-card/80 text-center space-y-4 max-w-lg mx-auto mt-10">
        <div className="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-foreground">
            {t.wastes.notFoundTitle}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t.wastes.notFoundDesc}
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleNavigate("/inventory/wastes")}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.wastes.btnBack}</span>
        </button>
      </div>
    );
  }

  const unitLabel = waste.Unit?.short_name || waste.Unit?.unit_code || "";
  const qtyVal = parseDecimal(waste.qty);
  const estLoss = getWasteEstimatedLoss(waste);

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      <div className="space-y-1">
        <button
          type="button"
          onClick={() => handleNavigate("/inventory/wastes")}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.wastes.btnBack}</span>
        </button>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.wastes.detailTitle}
          </h1>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums bg-destructive/10 text-destructive border border-destructive/20">
            -{qtyVal.toLocaleString(currentLanguage === "id" ? "id-ID" : "en-US")}{" "}
            {unitLabel}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground">
          {t.wastes.detailSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl border border-border/70 bg-card/80 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center">
              <Trash2 className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-foreground">
              {t.wastes.cardWasteInfo}
            </h2>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.wastes.labelWasteId}
              </span>
              <span className="font-mono font-semibold text-foreground">
                #{waste.id_waste}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.wastes.labelWasteDate}
              </span>
              <span className="font-medium text-foreground">
                {formatMovementDateTime(waste.waste_date, currentLanguage)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">{t.wastes.colQty}</span>
              <span className="font-bold text-destructive tabular-nums">
                -{qtyVal.toLocaleString(currentLanguage === "id" ? "id-ID" : "en-US")}{" "}
                {unitLabel}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground">
                {t.wastes.labelEstLoss}
              </span>
              <span className="font-bold text-foreground tabular-nums">
                {formatCurrency(estLoss)}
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
              {t.wastes.cardIngredientWarehouse}
            </h2>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.wastes.colIngredient}
              </span>
              <span className="font-semibold text-foreground text-right">
                {waste.Ingredient?.ingre_name || `#${waste.ingredient_id}`}
                {waste.Ingredient?.ingre_code
                  ? ` (${waste.Ingredient.ingre_code})`
                  : ""}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">
                {t.wastes.filterWarehouse}
              </span>
              <span className="font-semibold text-foreground text-right">
                {waste.Wirehouse?.wirehouse_name || `#${waste.wirehouse_id}`}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground">
                {t.wastes.labelOutlet}
              </span>
              <span className="font-medium text-foreground">
                {waste.Outlet?.outlet_name || `#${waste.outlet_id}`}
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
              {t.wastes.cardReasonUser}
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground">{t.wastes.colUser}</span>
              <span className="font-semibold text-foreground">
                {waste.CreatedByWas?.name || `User #${waste.created_by}`}
              </span>
            </div>
            <div className="space-y-1">
              <span className="text-muted-foreground block">
                {t.wastes.colReason}
              </span>
              <p className="p-3 rounded-xl bg-muted/30 border border-border/50 text-foreground whitespace-pre-wrap">
                {waste.reason}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
