import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Boxes,
  PackageCheck,
  AlertTriangle,
  CalendarClock,
  ChevronRight,
  RefreshCw,
  Info,
  Lock,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { stokBalanceService } from "@/services/stokBalanceService";
import { wirehouseService } from "@/services/wirehouseService";
import { ingredientService } from "@/services/ingredientService";
import { StokBalanceTable } from "@/components/stokBalances/StokBalanceTable";
import {
  StokBalanceFilterModal,
  defaultStokBalanceFilterCriteria,
} from "@/components/stokBalances/StokBalanceFilterModal";
import { StokBalanceTableSkeleton } from "@/components/stokBalances/StokBalanceSkeleton";
import { Server502 } from "@/components/common/Server502";
import type {
  StokBalance,
  StokBalanceFilterCriteria,
} from "@/types/stokBalance";
import type { Wirehouse } from "@/types/wirehouse";
import type { Ingredient, Unit } from "@/types/ingredient";
import {
  getExpiryMeta,
  getStockLevelStatus,
} from "@/utils/stokBalanceHelpers";

interface StokBalancesPageProps {
  onNavigate?: (path: string) => void;
}

export const StokBalancesPage: React.FC<StokBalancesPageProps> = ({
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

  const [balances, setBalances] = useState<StokBalance[]>([]);
  const [wirehouses, setWirehouses] = useState<Wirehouse[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  const [filterCriteria, setFilterCriteria] =
    useState<StokBalanceFilterCriteria>(defaultStokBalanceFilterCriteria);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const loadBalances = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);

    try {
      const [balRes, whRes, ingRes, unitRes] = await Promise.all([
        stokBalanceService.getAll(),
        wirehouseService.getAll(),
        ingredientService.getAll(),
        ingredientService.getUnits(),
      ]);

      if (!balRes.isLive) {
        setIsServerDown(true);
        return;
      }

      setBalances(balRes.data);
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
    loadBalances();
  }, [loadBalances]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCriteria.wirehouseId !== "all") count++;
    if (filterCriteria.ingredientId !== "all") count++;
    if (filterCriteria.stockStatus !== "all") count++;
    if (filterCriteria.expiryStatus !== "all") count++;
    return count;
  }, [filterCriteria]);

  const stats = useMemo(() => {
    const totalBatches = balances.length;
    const totalAvailable = balances.reduce(
      (sum, item) => sum + (Number(item.available_qty) || 0),
      0,
    );
    const totalReserved = balances.reduce(
      (sum, item) => sum + (Number(item.reserved_qty) || 0),
      0,
    );
    const lowOrEmpty = balances.filter((item) => {
      const st = getStockLevelStatus(item);
      return st === "low" || st === "empty";
    }).length;
    const expiringAlert = balances.filter((item) => {
      const exp = getExpiryMeta(item.expire_date);
      return exp.status === "expired" || exp.status === "expiring_soon";
    }).length;

    return {
      totalBatches,
      totalAvailable,
      totalReserved,
      lowOrEmpty,
      expiringAlert,
    };
  }, [balances]);

  const filteredBalances = useMemo(() => {
    return balances.filter((item) => {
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

      if (filterCriteria.stockStatus !== "all") {
        if (filterCriteria.stockStatus === "has_reserved") {
          if (item.reserved_qty <= 0) return false;
        } else {
          const level = getStockLevelStatus(item);
          if (level !== filterCriteria.stockStatus) return false;
        }
      }

      if (filterCriteria.expiryStatus !== "all") {
        const exp = getExpiryMeta(item.expire_date);
        if (exp.status !== filterCriteria.expiryStatus) return false;
      }

      return true;
    });
  }, [balances, filterCriteria]);

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12 animate-in fade-in duration-300">
        <StokBalanceTableSkeleton />
      </div>
    );
  }

  if (isServerDown) {
    return <Server502 onRetry={loadBalances} />;
  }

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span>{t.common.inventory}</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-foreground">
          {t.stokBalances.pageTitle}
        </span>
      </nav>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {t.stokBalances.pageTitle}
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-primary/10 text-primary border border-primary/20">
              <Info className="w-3 h-3" />
              <span>{t.stokBalances.readOnlyBadge}</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {t.stokBalances.pageSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadBalances}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-border/70 bg-card hover:bg-accent text-xs font-semibold text-foreground transition-all shadow-2xs cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.stokBalances.refreshButton}</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokBalances.totalBatches}
            </span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {stats.totalBatches.toLocaleString(
              currentLanguage === "id" ? "id-ID" : "en-US",
            )}
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokBalances.totalAvailableQty}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <PackageCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 flex-wrap">
            <p className="text-2xl font-bold text-foreground tabular-nums">
              {stats.totalAvailable.toLocaleString(
                currentLanguage === "id" ? "id-ID" : "en-US",
              )}
            </p>
            {stats.totalReserved > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400">
                <Lock className="w-3 h-3" />
                {stats.totalReserved} {t.stokBalances.reservedInfo}
              </span>
            )}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokBalances.lowOrEmptyStock}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {stats.lowOrEmpty}
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokBalances.expiringAlert}
            </span>
            <div className="w-8 h-8 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center">
              <CalendarClock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {stats.expiringAlert}
          </p>
        </div>
      </div>

      {/* Main DataTable */}
      <StokBalanceTable
        balances={filteredBalances}
        units={units}
        onDetail={(item) =>
          handleNavigate(`/inventory/stok-balances/detail/${item.id_stok_balance}`)
        }
        onOpenFilter={() => setIsFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Filter Modal */}
      <StokBalanceFilterModal
        isOpen={isFilterModalOpen}
        criteria={filterCriteria}
        wirehouses={wirehouses}
        ingredients={ingredients}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={setFilterCriteria}
        onReset={() => setFilterCriteria(defaultStokBalanceFilterCriteria)}
      />
    </div>
  );
};
