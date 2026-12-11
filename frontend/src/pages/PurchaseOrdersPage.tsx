import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Truck,
  FileText,
  PackageCheck,
  CheckCircle2,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { purchaseOrderService } from "@/services/purchaseOrderService";
import { ingredientService } from "@/services/ingredientService";
import { wirehouseService } from "@/services/wirehouseService";
import { userService } from "@/services/userService";
import { PurchaseOrderTable } from "@/components/purchaseOrders/PurchaseOrderTable";
import { PurchaseOrderFilterModal } from "@/components/purchaseOrders/PurchaseOrderFilterModal";
import {
  PurchaseOrderStatusModal,
  type TargetPOStatus,
} from "@/components/purchaseOrders/PurchaseOrderStatusModal";
import { PurchaseOrderTableSkeleton } from "@/components/purchaseOrders/PurchaseOrderSkeleton";
import { Server502 } from "@/components/common/Server502";
import type {
  PurchaseOrder,
  PurchaseOrderFilterCriteria,
} from "@/types/purchaseOrder";
import type { Supplier } from "@/types/ingredient";
import type { Wirehouse } from "@/types/wirehouse";
import type { User } from "@/types/user";

interface PurchaseOrdersPageProps {
  onNavigate?: (path: string) => void;
}

export const PurchaseOrdersPage: React.FC<PurchaseOrdersPageProps> = ({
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

  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [warehouses, setWarehouses] = useState<Wirehouse[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  const [filterCriteria, setFilterCriteria] =
    useState<PurchaseOrderFilterCriteria>({
      dateFrom: "",
      dateTo: "",
      supplierId: "all",
      warehouseId: "all",
      status: "all",
    });
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  // Status modal state
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);
  const [targetStatus, setTargetStatus] = useState<TargetPOStatus | null>(null);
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

  const loadPurchaseOrders = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);
    try {
      const [poRes, supRes, whRes, userRes] = await Promise.all([
        purchaseOrderService.getAll(),
        ingredientService.getSuppliers(),
        wirehouseService.getAll(),
        userService.getAll(),
      ]);

      if (!poRes.isLive) {
        setIsServerDown(true);
      } else {
        setPurchaseOrders(poRes.data);
        if (supRes.isLive) setSuppliers(supRes.data);
        if (whRes.isLive) setWarehouses(whRes.data);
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
      void loadPurchaseOrders();
    }, 0);
    return () => clearTimeout(id);
  }, [loadPurchaseOrders]);

  const filteredPOs = useMemo(() => {
    return purchaseOrders.filter((po) => {
      if (
        filterCriteria.supplierId !== "all" &&
        po.supplier_id !== filterCriteria.supplierId
      ) {
        return false;
      }
      if (
        filterCriteria.warehouseId !== "all" &&
        po.warehouse_id !== filterCriteria.warehouseId
      ) {
        return false;
      }
      if (
        filterCriteria.status !== "all" &&
        po.status_purchase !== filterCriteria.status
      ) {
        return false;
      }
      if (filterCriteria.dateFrom && po.order_date) {
        const d = po.order_date.slice(0, 10);
        if (d < filterCriteria.dateFrom) return false;
      }
      if (filterCriteria.dateTo && po.order_date) {
        const d = po.order_date.slice(0, 10);
        if (d > filterCriteria.dateTo) return false;
      }
      return true;
    });
  }, [purchaseOrders, filterCriteria]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCriteria.dateFrom || filterCriteria.dateTo) count++;
    if (filterCriteria.supplierId !== "all") count++;
    if (filterCriteria.warehouseId !== "all") count++;
    if (filterCriteria.status !== "all") count++;
    return count;
  }, [filterCriteria]);

  const stats = useMemo(() => {
    const total = purchaseOrders.length;
    const draftPending = purchaseOrders.filter(
      (p) => p.status_purchase === "draft" || p.status_purchase === "pending",
    ).length;
    const approvedPartial = purchaseOrders.filter(
      (p) =>
        p.status_purchase === "approved" ||
        p.status_purchase === "partially_received",
    ).length;
    const completed = purchaseOrders.filter(
      (p) => p.status_purchase === "completed",
    ).length;
    return { total, draftPending, approvedPartial, completed };
  }, [purchaseOrders]);

  const handleOpenStatusModal = (
    po: PurchaseOrder,
    target: TargetPOStatus,
  ) => {
    setSelectedPO(po);
    setTargetStatus(target);
    setStatusErrorMsg(null);
    setStatusModalOpen(true);
  };

  const handleConfirmStatusChange = async (approvedBy: number) => {
    if (!selectedPO || !targetStatus) return;
    setIsUpdatingStatus(true);
    setStatusErrorMsg(null);
    try {
      await purchaseOrderService.updateStatus(
        selectedPO.id_purchase,
        targetStatus,
        approvedBy,
      );
      setStatusModalOpen(false);
      setSelectedPO(null);
      setTargetStatus(null);
      showToast(t.purchaseOrders.toastStatusSuccess, "success");
      await loadPurchaseOrders();
    } catch (err) {
      setStatusErrorMsg(
        err instanceof Error ? err.message : t.purchaseOrders.toastError,
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (isLoading) {
    return <PurchaseOrderTableSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadPurchaseOrders} />;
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
        <span>{t.common.purchasing}</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-foreground">
          {t.purchaseOrders.title}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t.purchaseOrders.title}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {t.purchaseOrders.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadPurchaseOrders}
            title="Refresh"
            className="p-2.5 rounded-xl border border-border/80 bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleNavigate("/purchasing/purchase-orders/create")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.purchaseOrders.addPO}</span>
          </button>
        </div>
      </div>

      {/* Stat Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.purchaseOrders.statTotal}
            </span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">{stats.total}</div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.purchaseOrders.statDraftPending}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.draftPending}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.purchaseOrders.statApprovedPartial}
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <PackageCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.approvedPartial}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.purchaseOrders.statCompleted}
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
      <PurchaseOrderTable
        purchaseOrders={filteredPOs}
        onDetail={(po) =>
          handleNavigate(`/purchasing/purchase-orders/detail/${po.id_purchase}`)
        }
        onChangeStatus={handleOpenStatusModal}
        onOpenFilter={() => setIsFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Filter Modal */}
      <PurchaseOrderFilterModal
        isOpen={isFilterModalOpen}
        criteria={filterCriteria}
        suppliers={suppliers}
        warehouses={warehouses}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={(newCriteria) => setFilterCriteria(newCriteria)}
        onReset={() =>
          setFilterCriteria({
            dateFrom: "",
            dateTo: "",
            supplierId: "all",
            warehouseId: "all",
            status: "all",
          })
        }
      />

      {/* Status Modal */}
      <PurchaseOrderStatusModal
        isOpen={statusModalOpen}
        targetStatus={targetStatus}
        poLabel={
          selectedPO
            ? `${selectedPO.po_number || selectedPO.purchase_code} — ${selectedPO.Supplier?.supplier_name || `Supplier #${selectedPO.supplier_id}`}`
            : ""
        }
        users={users}
        isSubmitting={isUpdatingStatus}
        errorMsg={statusErrorMsg}
        onClose={() => {
          setStatusModalOpen(false);
          setSelectedPO(null);
          setTargetStatus(null);
          setStatusErrorMsg(null);
        }}
        onConfirm={handleConfirmStatusChange}
      />
    </div>
  );
};
