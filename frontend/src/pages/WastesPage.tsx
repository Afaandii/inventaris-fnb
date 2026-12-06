import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Plus,
  Trash2,
  PackageMinus,
  DollarSign,
  CalendarClock,
  ChevronRight,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { wasteService } from "@/services/wasteService";
import { wirehouseService } from "@/services/wirehouseService";
import { ingredientService } from "@/services/ingredientService";
import { WasteTable } from "@/components/wastes/WasteTable";
import {
  WasteFilterModal,
  defaultWasteFilterCriteria,
} from "@/components/wastes/WasteFilterModal";
import { WasteTableSkeleton } from "@/components/wastes/WasteSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { Waste, WasteFilterCriteria } from "@/types/waste";
import type { Wirehouse } from "@/types/wirehouse";
import type { Ingredient } from "@/types/ingredient";
import { parseDecimal } from "@/utils/stokMovementHelpers";
import { isSameLocalDate } from "@/utils/stokAdjustmentHelpers";
import { getWasteEstimatedLoss } from "@/utils/wasteHelpers";

interface WastesPageProps {
  onNavigate?: (path: string) => void;
}

export const WastesPage: React.FC<WastesPageProps> = ({ onNavigate }) => {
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

  const [wastes, setWastes] = useState<Waste[]>([]);
  const [wirehouses, setWirehouses] = useState<Wirehouse[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  const [filterCriteria, setFilterCriteria] = useState<WasteFilterCriteria>(
    defaultWasteFilterCriteria,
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

  const loadWastes = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);

    try {
      const [wasteRes, whRes, ingRes] = await Promise.all([
        wasteService.getAll(),
        wirehouseService.getAll(),
        ingredientService.getAll(),
      ]);

      if (!wasteRes.isLive) {
        setIsServerDown(true);
        return;
      }

      setWastes(wasteRes.data);
      if (whRes.isLive && whRes.data.length > 0) setWirehouses(whRes.data);
      if (ingRes.isLive && ingRes.data.length > 0) setIngredients(ingRes.data);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWastes();
  }, [loadWastes]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCriteria.wirehouseId !== "all") count++;
    if (filterCriteria.ingredientId !== "all") count++;
    if (filterCriteria.dateFrom) count++;
    if (filterCriteria.dateTo) count++;
    return count;
  }, [filterCriteria]);

  const stats = useMemo(() => {
    let totalQty = 0;
    let totalLoss = 0;
    let todayCount = 0;

    wastes.forEach((w) => {
      totalQty += parseDecimal(w.qty);
      totalLoss += getWasteEstimatedLoss(w);
      if (isSameLocalDate(w.waste_date)) todayCount++;
    });

    return {
      total: wastes.length,
      totalQty,
      totalLoss,
      todayCount,
    };
  }, [wastes]);

  const filteredWastes = useMemo(() => {
    return wastes.filter((item) => {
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

      if (filterCriteria.dateFrom) {
        const itemTime = new Date(item.waste_date).getTime();
        const fromTime = new Date(
          `${filterCriteria.dateFrom}T00:00:00`,
        ).getTime();
        if (itemTime < fromTime) return false;
      }

      if (filterCriteria.dateTo) {
        const itemTime = new Date(item.waste_date).getTime();
        const toTime = new Date(
          `${filterCriteria.dateTo}T23:59:59`,
        ).getTime();
        if (itemTime > toTime) return false;
      }

      return true;
    });
  }, [wastes, filterCriteria]);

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
        <WasteTableSkeleton />
      </div>
    );
  }

  if (isServerDown) {
    return <Server502 onRetry={loadWastes} />;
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
          {t.wastes.pageTitle}
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.wastes.pageTitle}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {t.wastes.pageSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadWastes}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-border/70 bg-card hover:bg-accent text-xs font-semibold text-foreground transition-all shadow-2xs cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.wastes.refreshButton}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate("/inventory/wastes/create")}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold transition-all shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.wastes.addButton}</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.wastes.totalWastes}
            </span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Trash2 className="w-4 h-4" />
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
              {t.wastes.totalQtyWasted}
            </span>
            <div className="w-8 h-8 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center">
              <PackageMinus className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {stats.totalQty.toLocaleString(
              currentLanguage === "id" ? "id-ID" : "en-US",
            )}
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.wastes.totalEstimatedLoss}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-bold text-foreground tabular-nums truncate">
            {formatCurrency(stats.totalLoss)}
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.wastes.todayWastes}
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <CalendarClock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {stats.todayCount}
          </p>
        </div>
      </div>

      {/* Table */}
      <WasteTable
        wastes={filteredWastes}
        onDetail={(item) =>
          handleNavigate(`/inventory/wastes/detail/${item.id_waste}`)
        }
        onOpenFilter={() => setIsFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Filter Modal */}
      <WasteFilterModal
        isOpen={isFilterModalOpen}
        criteria={filterCriteria}
        wirehouses={wirehouses}
        ingredients={ingredients}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={setFilterCriteria}
        onReset={() => setFilterCriteria(defaultWasteFilterCriteria)}
      />
    </div>
  );
};
