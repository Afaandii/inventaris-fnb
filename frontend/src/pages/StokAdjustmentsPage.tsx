import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Plus,
  SlidersHorizontal,
  TrendingUp,
  TrendingDown,
  CalendarCheck2,
  ChevronRight,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { stokAdjustmentService } from "@/services/stokAdjustmentService";
import { wirehouseService } from "@/services/wirehouseService";
import { ingredientService } from "@/services/ingredientService";
import { StokAdjustmentTable } from "@/components/stokAdjustments/StokAdjustmentTable";
import {
  StokAdjustmentFilterModal,
  defaultStokAdjustmentFilterCriteria,
} from "@/components/stokAdjustments/StokAdjustmentFilterModal";
import { StokAdjustmentTableSkeleton } from "@/components/stokAdjustments/StokAdjustmentSkeleton";
import { Server502 } from "@/components/common/Server502";
import type {
  StokAdjustment,
  StokAdjustmentFilterCriteria,
} from "@/types/stokAdjustment";
import type { Wirehouse } from "@/types/wirehouse";
import type { Ingredient } from "@/types/ingredient";
import {
  getAdjustmentDirection,
  isSameLocalDate,
} from "@/utils/stokAdjustmentHelpers";

interface StokAdjustmentsPageProps {
  onNavigate?: (path: string) => void;
}

export const StokAdjustmentsPage: React.FC<StokAdjustmentsPageProps> = ({
  onNavigate,
}) => {
  const { t, currentLanguage } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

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

  const [adjustments, setAdjustments] = useState<StokAdjustment[]>([]);
  const [wirehouses, setWirehouses] = useState<Wirehouse[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  const [filterCriteria, setFilterCriteria] =
    useState<StokAdjustmentFilterCriteria>(
      defaultStokAdjustmentFilterCriteria,
    );
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const state = location.state as { toast?: string } | null;
    if (state?.toast) {
      setToastMessage(state.toast);
      window.history.replaceState({}, document.title);
      const timer = setTimeout(() => setToastMessage(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [location.state]);

  const loadAdjustments = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);

    try {
      const [adjRes, whRes, ingRes] = await Promise.all([
        stokAdjustmentService.getAll(),
        wirehouseService.getAll(),
        ingredientService.getAll(),
      ]);

      if (!adjRes.isLive) {
        setIsServerDown(true);
        return;
      }

      setAdjustments(adjRes.data);
      if (whRes.isLive && whRes.data.length > 0) setWirehouses(whRes.data);
      if (ingRes.isLive && ingRes.data.length > 0) setIngredients(ingRes.data);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdjustments();
  }, [loadAdjustments]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCriteria.wirehouseId !== "all") count++;
    if (filterCriteria.ingredientId !== "all") count++;
    if (filterCriteria.direction !== "all") count++;
    if (filterCriteria.dateFrom) count++;
    if (filterCriteria.dateTo) count++;
    return count;
  }, [filterCriteria]);

  const stats = useMemo(() => {
    let positive = 0;
    let negative = 0;
    let todayCount = 0;

    adjustments.forEach((adj) => {
      const dir = getAdjustmentDirection(adj.qty);
      if (dir === "positive") positive++;
      else if (dir === "negative") negative++;
      if (isSameLocalDate(adj.adjustment_date)) todayCount++;
    });

    return {
      total: adjustments.length,
      positive,
      negative,
      todayCount,
    };
  }, [adjustments]);

  const filteredAdjustments = useMemo(() => {
    return adjustments.filter((item) => {
      if (
        filterCriteria.wirehouseId !== "all" &&
        item.wirehouse_id !== filterCriteria.wirehouseId
      ) {
        return false;
      }

      if (
        filterCriteria.ingredientId !== "all" &&
        item.ingredient_id !== filterCriteria.ingredientId
      ) {
        return false;
      }

      if (filterCriteria.direction !== "all") {
        if (getAdjustmentDirection(item.qty) !== filterCriteria.direction) {
          return false;
        }
      }

      if (filterCriteria.dateFrom) {
        const itemTime = new Date(item.adjustment_date).getTime();
        const fromTime = new Date(
          `${filterCriteria.dateFrom}T00:00:00`,
        ).getTime();
        if (itemTime < fromTime) return false;
      }

      if (filterCriteria.dateTo) {
        const itemTime = new Date(item.adjustment_date).getTime();
        const toTime = new Date(
          `${filterCriteria.dateTo}T23:59:59`,
        ).getTime();
        if (itemTime > toTime) return false;
      }

      return true;
    });
  }, [adjustments, filterCriteria]);

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12 animate-in fade-in duration-300">
        <StokAdjustmentTableSkeleton />
      </div>
    );
  }

  if (isServerDown) {
    return <Server502 onRetry={loadAdjustments} />;
  }

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-xl animate-in slide-in-from-bottom-4 duration-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span>{t.common.inventory}</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-foreground">
          {t.stokAdjustments.pageTitle}
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.stokAdjustments.pageTitle}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {t.stokAdjustments.pageSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadAdjustments}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-border/70 bg-card hover:bg-accent text-xs font-semibold text-foreground transition-all shadow-2xs cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.stokAdjustments.refreshButton}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate("/inventory/stok-adjustments/create")}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold transition-all shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.stokAdjustments.addButton}</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokAdjustments.totalAdjustments}
            </span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {stats.total.toLocaleString(
              currentLanguage === "id" ? "id-ID" : "en-US",
            )}
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokAdjustments.positiveAdjustments}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {stats.positive}
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokAdjustments.negativeAdjustments}
            </span>
            <div className="w-8 h-8 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {stats.negative}
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokAdjustments.todayAdjustments}
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <CalendarCheck2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {stats.todayCount}
          </p>
        </div>
      </div>

      {/* Table */}
      <StokAdjustmentTable
        adjustments={filteredAdjustments}
        onDetail={(item) =>
          handleNavigate(
            `/inventory/stok-adjustments/detail/${item.id_stok_adjustment}`,
          )
        }
        onOpenFilter={() => setIsFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Filter Modal */}
      <StokAdjustmentFilterModal
        isOpen={isFilterModalOpen}
        criteria={filterCriteria}
        wirehouses={wirehouses}
        ingredients={ingredients}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={setFilterCriteria}
        onReset={() => setFilterCriteria(defaultStokAdjustmentFilterCriteria)}
      />
    </div>
  );
};
