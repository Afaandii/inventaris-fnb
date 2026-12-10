import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  ChefHat,
  FileText,
  Play,
  CheckCircle2,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { productionService } from "@/services/productionService";
import { productService } from "@/services/productService";
import { wirehouseService } from "@/services/wirehouseService";
import { outletService } from "@/services/outletService";
import { userService } from "@/services/userService";
import { ProductionTable } from "@/components/productions/ProductionTable";
import { ProductionFilterModal } from "@/components/productions/ProductionFilterModal";
import {
  ProductionStatusModal,
  type TargetProductionStatus,
} from "@/components/productions/ProductionStatusModal";
import { ProductionTableSkeleton } from "@/components/productions/ProductionSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { Production, ProductionFilterCriteria } from "@/types/production";
import type { Product } from "@/types/product";
import type { Wirehouse } from "@/types/wirehouse";
import type { Outlet } from "@/types/outlet";
import type { User } from "@/types/user";

interface ProductionsPageProps {
  onNavigate?: (path: string) => void;
}

export const ProductionsPage: React.FC<ProductionsPageProps> = ({
  onNavigate,
}) => {
  const { t } = useTranslation();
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

  const [productions, setProductions] = useState<Production[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Wirehouse[]>([]);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  const [filterCriteria, setFilterCriteria] =
    useState<ProductionFilterCriteria>({
      dateFrom: "",
      dateTo: "",
      productId: "all",
      warehouseId: "all",
      outletId: "all",
      status: "all",
    });
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  // Status modal state
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [selectedProduction, setSelectedProduction] =
    useState<Production | null>(null);
  const [targetStatus, setTargetStatus] =
    useState<TargetProductionStatus | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusErrorMsg, setStatusErrorMsg] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<"success" | "error">("success");

  const showToast = useCallback(
    (msg: string, type: "success" | "error" = "success") => {
      setToastType(type);
      setToastMessage(msg);
      setTimeout(() => {
        setToastMessage(null);
      }, 3500);
    },
    [],
  );

  const loadProductions = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);
    try {
      const [prodBatchRes, prodRes, whRes, outRes, userRes] = await Promise.all([
        productionService.getAll(),
        productService.getAll(),
        wirehouseService.getAll(),
        outletService.getAll(),
        userService.getAll(),
      ]);

      if (!prodBatchRes.isLive) {
        setIsServerDown(true);
      } else {
        setProductions(prodBatchRes.data);
        if (prodRes.isLive) setProducts(prodRes.data);
        if (whRes.isLive) setWarehouses(whRes.data);
        if (outRes.isLive) setOutlets(outRes.data);
        if (userRes.isLive) setUsers(userRes.data);
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadProductions();
    }, 0);
    return () => clearTimeout(id);
  }, [loadProductions]);

  const filteredProductions = useMemo(() => {
    return productions.filter((item) => {
      if (
        filterCriteria.productId !== "all" &&
        item.product_id !== filterCriteria.productId
      ) {
        return false;
      }
      if (
        filterCriteria.warehouseId !== "all" &&
        item.warehouse_id !== filterCriteria.warehouseId
      ) {
        return false;
      }
      if (
        filterCriteria.outletId !== "all" &&
        item.outlet_id !== filterCriteria.outletId
      ) {
        return false;
      }
      if (
        filterCriteria.status !== "all" &&
        item.status_production !== filterCriteria.status
      ) {
        return false;
      }
      if (filterCriteria.dateFrom && item.production_date) {
        const d = item.production_date.slice(0, 10);
        if (d < filterCriteria.dateFrom) return false;
      }
      if (filterCriteria.dateTo && item.production_date) {
        const d = item.production_date.slice(0, 10);
        if (d > filterCriteria.dateTo) return false;
      }
      return true;
    });
  }, [productions, filterCriteria]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCriteria.dateFrom || filterCriteria.dateTo) count++;
    if (filterCriteria.productId !== "all") count++;
    if (filterCriteria.warehouseId !== "all") count++;
    if (filterCriteria.outletId !== "all") count++;
    if (filterCriteria.status !== "all") count++;
    return count;
  }, [filterCriteria]);

  const stats = useMemo(() => {
    const total = productions.length;
    const draft = productions.filter(
      (p) => p.status_production === "draft",
    ).length;
    const inProgress = productions.filter(
      (p) => p.status_production === "in_progress",
    ).length;
    const completed = productions.filter(
      (p) => p.status_production === "completed",
    ).length;
    return { total, draft, inProgress, completed };
  }, [productions]);

  const handleOpenStatusModal = (
    production: Production,
    target: TargetProductionStatus,
  ) => {
    setSelectedProduction(production);
    setTargetStatus(target);
    setStatusErrorMsg(null);
    setStatusModalOpen(true);
  };

  const handleConfirmStatusChange = async (userId: number) => {
    if (!selectedProduction || !targetStatus) return;
    setIsUpdatingStatus(true);
    setStatusErrorMsg(null);
    try {
      await productionService.updateStatus(
        selectedProduction.id_production,
        targetStatus,
        userId,
      );
      setStatusModalOpen(false);
      setSelectedProduction(null);
      setTargetStatus(null);
      showToast(t.productions.toastStatusSuccess, "success");
      await loadProductions();
    } catch (err) {
      setStatusErrorMsg(
        err instanceof Error ? err.message : t.productions.toastError,
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (isLoading) {
    return <ProductionTableSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadProductions} />;
  }

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-300">
      {toastMessage && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-semibold animate-in slide-in-from-bottom-4 duration-200 ${
            toastType === "success"
              ? "bg-emerald-600 text-white border-emerald-500"
              : "bg-destructive text-destructive-foreground border-destructive"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span>{t.common.production}</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-foreground">
          {t.productions.title}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.productions.title}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {t.productions.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadProductions}
            title="Refresh"
            className="p-2.5 rounded-xl border border-border/80 bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleNavigate("/production/productions/create")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.productions.addProduction}</span>
          </button>
        </div>
      </div>

      {/* Stat Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.productions.statTotal}
            </span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <ChefHat className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">{stats.total}</div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.productions.statDraft}
            </span>
            <div className="w-8 h-8 rounded-xl bg-muted text-muted-foreground flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">{stats.draft}</div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.productions.statInProgress}
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Play className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.inProgress}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.productions.statCompleted}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.completed}
          </div>
        </div>
      </div>

      {/* Data Table */}
      <ProductionTable
        productions={filteredProductions}
        onDetail={(item) =>
          handleNavigate(`/production/productions/detail/${item.id_production}`)
        }
        onChangeStatus={handleOpenStatusModal}
        onOpenFilter={() => setIsFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Filter Modal */}
      <ProductionFilterModal
        isOpen={isFilterModalOpen}
        criteria={filterCriteria}
        products={products}
        warehouses={warehouses}
        outlets={outlets}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={(newCriteria) => setFilterCriteria(newCriteria)}
        onReset={() =>
          setFilterCriteria({
            dateFrom: "",
            dateTo: "",
            productId: "all",
            warehouseId: "all",
            outletId: "all",
            status: "all",
          })
        }
      />

      {/* Status Modal */}
      <ProductionStatusModal
        isOpen={statusModalOpen}
        targetStatus={targetStatus}
        batchLabel={
          selectedProduction
            ? `Batch #${selectedProduction.id_production} — ${selectedProduction.Product?.prod_name || `Product #${selectedProduction.product_id}`}`
            : ""
        }
        users={users}
        isSubmitting={isUpdatingStatus}
        errorMsg={statusErrorMsg}
        onClose={() => {
          setStatusModalOpen(false);
          setSelectedProduction(null);
          setTargetStatus(null);
          setStatusErrorMsg(null);
        }}
        onConfirm={handleConfirmStatusChange}
      />
    </div>
  );
};
