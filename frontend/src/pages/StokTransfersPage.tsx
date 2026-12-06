import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Plus,
  ArrowLeftRight,
  Clock,
  CheckCircle2,
  XCircle,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { stokTransferService } from "@/services/stokTransferService";
import { wirehouseService } from "@/services/wirehouseService";
import { StokTransferTable } from "@/components/stokTransfers/StokTransferTable";
import {
  StokTransferFilterModal,
  defaultStokTransferFilterCriteria,
} from "@/components/stokTransfers/StokTransferFilterModal";
import { StokTransferTableSkeleton } from "@/components/stokTransfers/StokTransferSkeleton";
import { Server502 } from "@/components/common/Server502";
import type {
  StokTransfer,
  StokTransferFilterCriteria,
} from "@/types/stokTransfer";
import type { Wirehouse } from "@/types/wirehouse";

interface StokTransfersPageProps {
  onNavigate?: (path: string) => void;
}

export const StokTransfersPage: React.FC<StokTransfersPageProps> = ({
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

  const [transfers, setTransfers] = useState<StokTransfer[]>([]);
  const [wirehouses, setWirehouses] = useState<Wirehouse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  const [filterCriteria, setFilterCriteria] =
    useState<StokTransferFilterCriteria>(defaultStokTransferFilterCriteria);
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

  const loadTransfers = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);

    try {
      const [trfRes, whRes] = await Promise.all([
        stokTransferService.getAll(),
        wirehouseService.getAll(),
      ]);

      if (!trfRes.isLive) {
        setIsServerDown(true);
        return;
      }

      setTransfers(trfRes.data);
      if (whRes.isLive && whRes.data.length > 0) setWirehouses(whRes.data);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTransfers();
  }, [loadTransfers]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCriteria.warehouseFrom !== "all") count++;
    if (filterCriteria.warehouseTo !== "all") count++;
    if (filterCriteria.status !== "all") count++;
    if (filterCriteria.dateFrom) count++;
    if (filterCriteria.dateTo) count++;
    return count;
  }, [filterCriteria]);

  const stats = useMemo(() => {
    let pending = 0;
    let completed = 0;
    let cancelled = 0;

    transfers.forEach((tr) => {
      if (tr.status_transfer === "draft" || tr.status_transfer === "approved") {
        pending++;
      } else if (tr.status_transfer === "completed") {
        completed++;
      } else if (tr.status_transfer === "cancelled") {
        cancelled++;
      }
    });

    return {
      total: transfers.length,
      pending,
      completed,
      cancelled,
    };
  }, [transfers]);

  const filteredTransfers = useMemo(() => {
    return transfers.filter((item) => {
      if (
        filterCriteria.warehouseFrom !== "all" &&
        item.warehouse_from !== filterCriteria.warehouseFrom
      ) {
        return false;
      }

      if (
        filterCriteria.warehouseTo !== "all" &&
        item.warehouse_to !== filterCriteria.warehouseTo
      ) {
        return false;
      }

      if (
        filterCriteria.status !== "all" &&
        item.status_transfer !== filterCriteria.status
      ) {
        return false;
      }

      if (filterCriteria.dateFrom) {
        const itemTime = new Date(item.transfer_date).getTime();
        const fromTime = new Date(
          `${filterCriteria.dateFrom}T00:00:00`,
        ).getTime();
        if (itemTime < fromTime) return false;
      }

      if (filterCriteria.dateTo) {
        const itemTime = new Date(item.transfer_date).getTime();
        const toTime = new Date(
          `${filterCriteria.dateTo}T23:59:59`,
        ).getTime();
        if (itemTime > toTime) return false;
      }

      return true;
    });
  }, [transfers, filterCriteria]);

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12 animate-in fade-in duration-300">
        <StokTransferTableSkeleton />
      </div>
    );
  }

  if (isServerDown) {
    return <Server502 onRetry={loadTransfers} />;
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
          {t.stokTransfers.pageTitle}
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.stokTransfers.pageTitle}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {t.stokTransfers.pageSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadTransfers}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-border/70 bg-card hover:bg-accent text-xs font-semibold text-foreground transition-all shadow-2xs cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.stokTransfers.refreshButton}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate("/inventory/stok-transfers/create")}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold transition-all shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.stokTransfers.addButton}</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokTransfers.totalTransfers}
            </span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <ArrowLeftRight className="w-4 h-4" />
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
              {t.stokTransfers.pendingTransfers}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {stats.pending}
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokTransfers.completedTransfers}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {stats.completed}
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-border/60 bg-card/70 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.stokTransfers.cancelledTransfers}
            </span>
            <div className="w-8 h-8 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-foreground tabular-nums">
            {stats.cancelled}
          </p>
        </div>
      </div>

      {/* Table */}
      <StokTransferTable
        transfers={filteredTransfers}
        onDetail={(item) =>
          handleNavigate(
            `/inventory/stok-transfers/detail/${item.id_stok_transfer}`,
          )
        }
        onOpenFilter={() => setIsFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Filter Modal */}
      <StokTransferFilterModal
        isOpen={isFilterModalOpen}
        criteria={filterCriteria}
        wirehouses={wirehouses}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={setFilterCriteria}
        onReset={() => setFilterCriteria(defaultStokTransferFilterCriteria)}
      />
    </div>
  );
};
