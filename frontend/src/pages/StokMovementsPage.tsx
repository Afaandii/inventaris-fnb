import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  History,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ChevronRight,
  RefreshCw,
  Info,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { stokMovementService } from "@/services/stokMovementService";
import { wirehouseService } from "@/services/wirehouseService";
import { ingredientService } from "@/services/ingredientService";
import { StokMovementTable } from "@/components/stokMovements/StokMovementTable";
import {
  StokMovementFilterModal,
  defaultStokMovementFilterCriteria,
} from "@/components/stokMovements/StokMovementFilterModal";
import { StokMovementTableSkeleton } from "@/components/stokMovements/StokMovementSkeleton";
import { Server502 } from "@/components/common/Server502";
import type {
  StokMovement,
  StokMovementFilterCriteria,
} from "@/types/stokMovement";
import type { Wirehouse } from "@/types/wirehouse";
import type { Ingredient, Unit } from "@/types/ingredient";
import { parseDecimal } from "@/utils/stokMovementHelpers";

interface StokMovementsPageProps {
  onNavigate?: (path: string) => void;
}

export const StokMovementsPage: React.FC<StokMovementsPageProps> = ({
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

  const [movements, setMovements] = useState<StokMovement[]>([]);
  const [wirehouses, setWirehouses] = useState<Wirehouse[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  const [filterCriteria, setFilterCriteria] =
    useState<StokMovementFilterCriteria>(defaultStokMovementFilterCriteria);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const loadMovements = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);

    try {
      const [movRes, whRes, ingRes, unitRes] = await Promise.all([
        stokMovementService.getAll(),
        wirehouseService.getAll(),
        ingredientService.getAll(),
        ingredientService.getUnits(),
      ]);

      if (!movRes.isLive) {
        setIsServerDown(true);
        return;
      }

      setMovements(movRes.data);
      if (whRes.isLive && whRes.data.length > 0) setWirehouses(whRes.data);
      if (ingRes.isLive && ingRes.data.length > 0) setIngredients(ingRes.data);
      if (unitRes.isLive && unitRes.data.length > 0) setUnits(unitRes.data);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMovements();
  }, [loadMovements]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCriteria.wirehouseId !== "all") count++;
    if (filterCriteria.ingredientId !== "all") count++;
    if (filterCriteria.movementType !== "all") count++;
    if (filterCriteria.referenceType !== "all") count++;
    if (filterCriteria.startDate) count++;
    if (filterCriteria.endDate) count++;
    return count;
  }, [filterCriteria]);

  const stats = useMemo(() => {
    let inCount = 0;
    let inQty = 0;
    let outCount = 0;
    let outQty = 0;
    let transferCount = 0;

    movements.forEach((m) => {
      const q = parseDecimal(m.qty);
      if (m.movement_type === "in") {
        inCount++;
        inQty += q;
      } else if (m.movement_type === "out") {
        outCount++;
        outQty += q;
      } else if (m.movement_type === "transfer") {
        transferCount++;
      }
    });

    return {
      total: movements.length,
      inCount,
      inQty,
      outCount,
      outQty,
      transferCount,
    };
  }, [movements]);

  const filteredMovements = useMemo(() => {
    return movements.filter((item) => {
      if (filterCriteria.wirehouseId !== "all") {
        const wh = filterCriteria.wirehouseId;
        if (item.wirehouse_from !== wh && item.wirehouse_to !== wh) {
          return false;
        }
      }

      if (
        filterCriteria.ingredientId !== "all" &&
        item.ingredient_id !== filterCriteria.ingredientId
      ) {
        return false;
      }

      if (
        filterCriteria.movementType !== "all" &&
        item.movement_type !== filterCriteria.movementType
      ) {
        return false;
      }

      if (
        filterCriteria.referenceType !== "all" &&
        item.reference_type !== filterCriteria.referenceType
      ) {
        return false;
      }

      if (filterCriteria.startDate) {
        const itemTime = new Date(item.movement_date).getTime();
        const startTime = new Date(
          `${filterCriteria.startDate}T00:00:00`,
        ).getTime();
        if (itemTime < startTime) return false;
      }

      if (filterCriteria.endDate) {
        const itemTime = new Date(item.movement_date).getTime();
        const endTime = new Date(
          `${filterCriteria.endDate}T23:59:59`,
        ).getTime();
        if (itemTime > endTime) return false;
      }

      return true;
    });
  }, [movements, filterCriteria]);

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12 animate-in fade-in duration-300">
        <StokMovementTableSkeleton />
      </div>
    );
  }

  if (isServerDown) {
    return <Server502 onRetry={loadMovements} />;
  }

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span>{t.common.inventory}</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-foreground">
          {t.stokMovements.pageTitle}
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {t.stokMovements.pageTitle}
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-primary/10 text-primary border border-primary/20">
              <Info className="w-3 h-3" />
              <span>{t.stokMovements.readOnlyBadge}</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {t.stokMovements.pageSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadMovements}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-border/70 bg-card hover:bg-accent text-xs font-semibold text-foreground transition-all shadow-2xs cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.stokMovements.refreshButton}</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokMovements.totalTransactions}
            </span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <History className="w-4 h-4" />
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
              {t.stokMovements.totalIn}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 flex-wrap">
            <p className="text-2xl font-bold text-foreground tabular-nums">
              {stats.inCount}
            </p>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium tabular-nums">
              (+
              {stats.inQty.toLocaleString(
                currentLanguage === "id" ? "id-ID" : "en-US",
              )}
              )
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokMovements.totalOut}
            </span>
            <div className="w-8 h-8 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 flex-wrap">
            <p className="text-2xl font-bold text-foreground tabular-nums">
              {stats.outCount}
            </p>
            <span className="text-[11px] text-destructive font-medium tabular-nums">
              (-
              {stats.outQty.toLocaleString(
                currentLanguage === "id" ? "id-ID" : "en-US",
              )}
              )
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokMovements.totalTransfer}
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-bold text-foreground tabular-nums">
              {stats.transferCount}
            </p>
            <span className="text-[11px] text-muted-foreground">
              {t.stokMovements.txSuffix}
            </span>
          </div>
        </div>
      </div>

      {/* Main DataTable */}
      <StokMovementTable
        movements={filteredMovements}
        units={units}
        onDetail={(item) =>
          handleNavigate(
            `/inventory/stok-movements/detail/${item.id_stok_movement}`,
          )
        }
        onOpenFilter={() => setIsFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Filter Modal */}
      <StokMovementFilterModal
        isOpen={isFilterModalOpen}
        criteria={filterCriteria}
        wirehouses={wirehouses}
        ingredients={ingredients}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={setFilterCriteria}
        onReset={() => setFilterCriteria(defaultStokMovementFilterCriteria)}
      />
    </div>
  );
};
