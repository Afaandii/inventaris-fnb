import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Plus,
  ClipboardList,
  FileEdit,
  CheckCircle2,
  ClipboardCheck,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { stokOpnameService } from "@/services/stokOpnameService";
import { wirehouseService } from "@/services/wirehouseService";
import { StokOpnameTable } from "@/components/stokOpnames/StokOpnameTable";
import {
  StokOpnameFilterModal,
  defaultStokOpnameFilterCriteria,
} from "@/components/stokOpnames/StokOpnameFilterModal";
import { StokOpnameTableSkeleton } from "@/components/stokOpnames/StokOpnameSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { StokOpname, StokOpnameFilterCriteria } from "@/types/stokOpname";
import type { Wirehouse } from "@/types/wirehouse";

interface StokOpnamesPageProps {
  onNavigate?: (path: string) => void;
}

export const StokOpnamesPage: React.FC<StokOpnamesPageProps> = ({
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

  const [opnames, setOpnames] = useState<StokOpname[]>([]);
  const [wirehouses, setWirehouses] = useState<Wirehouse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  const [filterCriteria, setFilterCriteria] =
    useState<StokOpnameFilterCriteria>(defaultStokOpnameFilterCriteria);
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

  const loadOpnames = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);

    try {
      const [opnRes, whRes] = await Promise.all([
        stokOpnameService.getAll(),
        wirehouseService.getAll(),
      ]);

      if (!opnRes.isLive) {
        setIsServerDown(true);
        return;
      }

      setOpnames(opnRes.data);
      if (whRes.isLive && whRes.data.length > 0) setWirehouses(whRes.data);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOpnames();
  }, [loadOpnames]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCriteria.wirehouseId !== "all") count++;
    if (filterCriteria.status !== "all") count++;
    if (filterCriteria.dateFrom) count++;
    if (filterCriteria.dateTo) count++;
    return count;
  }, [filterCriteria]);

  const stats = useMemo(() => {
    let draft = 0;
    let approved = 0;
    let completed = 0;

    opnames.forEach((op) => {
      if (op.status_opname === "draft") draft++;
      else if (op.status_opname === "approved") approved++;
      else if (op.status_opname === "completed") completed++;
    });

    return {
      total: opnames.length,
      draft,
      approved,
      completed,
    };
  }, [opnames]);

  const filteredOpnames = useMemo(() => {
    return opnames.filter((item) => {
      if (
        filterCriteria.wirehouseId !== "all" &&
        item.wirehouse_id !== filterCriteria.wirehouseId
      ) {
        return false;
      }

      if (
        filterCriteria.status !== "all" &&
        item.status_opname !== filterCriteria.status
      ) {
        return false;
      }

      if (filterCriteria.dateFrom) {
        const itemTime = new Date(item.opname_date).getTime();
        const fromTime = new Date(
          `${filterCriteria.dateFrom}T00:00:00`,
        ).getTime();
        if (itemTime < fromTime) return false;
      }

      if (filterCriteria.dateTo) {
        const itemTime = new Date(item.opname_date).getTime();
        const toTime = new Date(
          `${filterCriteria.dateTo}T23:59:59`,
        ).getTime();
        if (itemTime > toTime) return false;
      }

      return true;
    });
  }, [opnames, filterCriteria]);

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12 animate-in fade-in duration-300">
        <StokOpnameTableSkeleton />
      </div>
    );
  }

  if (isServerDown) {
    return <Server502 onRetry={loadOpnames} />;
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
          {t.stokOpnames.pageTitle}
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.stokOpnames.pageTitle}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {t.stokOpnames.pageSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadOpnames}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-border/70 bg-card hover:bg-accent text-xs font-semibold text-foreground transition-all shadow-2xs cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.stokOpnames.refreshButton}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate("/inventory/stok-opnames/create")}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold transition-all shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.stokOpnames.addButton}</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokOpnames.totalOpnames}
            </span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <ClipboardList className="w-4 h-4" />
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
              {t.stokOpnames.draftOpnames}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <FileEdit className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {stats.draft}
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokOpnames.approvedOpnames}
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {stats.approved}
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokOpnames.completedOpnames}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ClipboardCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {stats.completed}
          </p>
        </div>
      </div>

      {/* Table */}
      <StokOpnameTable
        opnames={filteredOpnames}
        onDetail={(item) =>
          handleNavigate(`/inventory/stok-opnames/detail/${item.id_stok_opname}`)
        }
        onOpenFilter={() => setIsFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Filter Modal */}
      <StokOpnameFilterModal
        isOpen={isFilterModalOpen}
        criteria={filterCriteria}
        wirehouses={wirehouses}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={setFilterCriteria}
        onReset={() => setFilterCriteria(defaultStokOpnameFilterCriteria)}
      />
    </div>
  );
};
