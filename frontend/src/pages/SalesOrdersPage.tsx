import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Receipt,
  Clock,
  CheckCircle2,
  Wallet,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { salesOrderService } from "@/services/salesOrderService";
import { outletService } from "@/services/outletService";
import { userService } from "@/services/userService";
import { SalesOrderTable } from "@/components/salesOrders/SalesOrderTable";
import { SalesOrderFilterModal } from "@/components/salesOrders/SalesOrderFilterModal";
import {
  SalesOrderStatusModal,
  type TargetSalesOrderStatus,
} from "@/components/salesOrders/SalesOrderStatusModal";
import { SalesOrderTableSkeleton } from "@/components/salesOrders/SalesOrderSkeleton";
import { Server502 } from "@/components/common/Server502";
import type {
  SalesOrder,
  SalesOrderFilterCriteria,
} from "@/types/salesOrder";
import type { Outlet } from "@/types/outlet";
import type { User } from "@/types/user";

interface SalesOrdersPageProps {
  onNavigate?: (path: string) => void;
}

export const SalesOrdersPage: React.FC<SalesOrdersPageProps> = ({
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

  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>([]);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  const [filterCriteria, setFilterCriteria] =
    useState<SalesOrderFilterCriteria>({
      dateFrom: "",
      dateTo: "",
      outletId: "all",
      orderType: "all",
      status: "all",
      paymentStatus: "all",
    });
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<SalesOrder | null>(null);
  const [targetStatus, setTargetStatus] =
    useState<TargetSalesOrderStatus | null>(null);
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

  const loadSalesOrders = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);
    try {
      const [ordersRes, outletsRes, usersRes] = await Promise.all([
        salesOrderService.getAll(),
        outletService.getAll(),
        userService.getAll(),
      ]);

      if (!ordersRes.isLive) {
        setIsServerDown(true);
      } else {
        setSalesOrders(ordersRes.data);
      }
      setOutlets(outletsRes.data);
      setUsers(usersRes.data);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadSalesOrders();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadSalesOrders]);

  const filteredOrders = useMemo(() => {
    return salesOrders.filter((order) => {
      if (
        filterCriteria.outletId !== "all" &&
        order.outlet_id !== filterCriteria.outletId
      ) {
        return false;
      }
      if (
        filterCriteria.orderType !== "all" &&
        order.order_type !== filterCriteria.orderType
      ) {
        return false;
      }
      if (
        filterCriteria.status !== "all" &&
        order.status_order !== filterCriteria.status
      ) {
        return false;
      }
      if (
        filterCriteria.paymentStatus !== "all" &&
        order.payment_status !== filterCriteria.paymentStatus
      ) {
        return false;
      }

      const orderDateStr = (order.order_date || order.created_at || "").slice(
        0,
        10,
      );
      if (filterCriteria.dateFrom && orderDateStr < filterCriteria.dateFrom) {
        return false;
      }
      if (filterCriteria.dateTo && orderDateStr > filterCriteria.dateTo) {
        return false;
      }
      return true;
    });
  }, [salesOrders, filterCriteria]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCriteria.dateFrom) count++;
    if (filterCriteria.dateTo) count++;
    if (filterCriteria.outletId !== "all") count++;
    if (filterCriteria.orderType !== "all") count++;
    if (filterCriteria.status !== "all") count++;
    if (filterCriteria.paymentStatus !== "all") count++;
    return count;
  }, [filterCriteria]);

  const stats = useMemo(() => {
    const total = salesOrders.length;
    const inProgress = salesOrders.filter(
      (o) =>
        o.status_order === "confirmed" ||
        o.status_order === "processing" ||
        o.status_order === "ready",
    ).length;
    const completed = salesOrders.filter(
      (o) => o.status_order === "completed",
    ).length;
    const totalSales = salesOrders
      .filter((o) => o.status_order !== "cancelled")
      .reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);

    return { total, inProgress, completed, totalSales };
  }, [salesOrders]);

  const formatCurrency = useCallback(
    (val: number) => {
      return new Intl.NumberFormat(
        currentLanguage === "id" ? "id-ID" : "en-US",
        {
          style: "currency",
          currency: "IDR",
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        },
      ).format(val);
    },
    [currentLanguage],
  );

  const handleOpenStatusModal = (
    order: SalesOrder,
    nextStatus: TargetSalesOrderStatus,
  ) => {
    setSelectedOrder(order);
    setTargetStatus(nextStatus);
    setStatusErrorMsg(null);
    setStatusModalOpen(true);
  };

  const handleConfirmStatusChange = async (userId: number) => {
    if (!selectedOrder || !targetStatus) return;
    setIsUpdatingStatus(true);
    setStatusErrorMsg(null);
    try {
      if (targetStatus === "cancelled") {
        await salesOrderService.cancelOrder(
          selectedOrder.id_sales_order,
          userId,
        );
        showToast(t.salesOrders.toastCancelSuccess, "success");
      } else {
        await salesOrderService.updateStatus(
          selectedOrder.id_sales_order,
          targetStatus,
          userId,
        );
        showToast(t.salesOrders.toastStatusSuccess, "success");
      }
      setStatusModalOpen(false);
      await loadSalesOrders();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : t.salesOrders.toastError;
      setStatusErrorMsg(msg);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (isLoading) {
    return <SalesOrderTableSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadSalesOrders} />;
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border text-xs sm:text-sm font-medium animate-in fade-in slide-in-from-bottom-4 duration-200 ${
            toastType === "success"
              ? "bg-emerald-600 text-white border-emerald-500"
              : "bg-rose-600 text-white border-rose-500"
          }`}
        >
          {toastMessage}
        </div>
      )}

      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span>{t.salesOrders.breadcrumbModule}</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-foreground font-medium">
          {t.salesOrders.title}
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {t.salesOrders.title}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            {t.salesOrders.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadSalesOrders}
            title={t.salesOrders.btnRefresh}
            className="p-2.5 rounded-xl border border-border bg-card hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleNavigate("/sales/sales-orders/create")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs sm:text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{t.salesOrders.btnCreate}</span>
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 backdrop-blur-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.salesOrders.statTotalOrders}
            </span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">{stats.total}</div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 backdrop-blur-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.salesOrders.statInProgress}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.inProgress}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 backdrop-blur-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.salesOrders.statCompleted}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.completed}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 backdrop-blur-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.salesOrders.statTotalSales}
            </span>
            <div className="w-8 h-8 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-xl font-bold text-foreground truncate">
            {formatCurrency(stats.totalSales)}
          </div>
        </div>
      </div>

      {/* Table */}
      <SalesOrderTable
        salesOrders={filteredOrders}
        onDetail={(order) =>
          handleNavigate(`/sales/sales-orders/detail/${order.id_sales_order}`)
        }
        onChangeStatus={handleOpenStatusModal}
        onOpenFilter={() => setIsFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Filter Modal */}
      <SalesOrderFilterModal
        isOpen={isFilterModalOpen}
        criteria={filterCriteria}
        outlets={outlets}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={(criteria) => setFilterCriteria(criteria)}
        onReset={() =>
          setFilterCriteria({
            dateFrom: "",
            dateTo: "",
            outletId: "all",
            orderType: "all",
            status: "all",
            paymentStatus: "all",
          })
        }
      />

      {/* Status Modal */}
      <SalesOrderStatusModal
        isOpen={statusModalOpen}
        targetStatus={targetStatus}
        orderLabel={selectedOrder?.order_number || ""}
        users={users}
        isSubmitting={isUpdatingStatus}
        errorMsg={statusErrorMsg}
        onClose={() => {
          if (!isUpdatingStatus) setStatusModalOpen(false);
        }}
        onConfirm={handleConfirmStatusChange}
      />
    </div>
  );
};
