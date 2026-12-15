import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  CreditCard,
  CheckCircle2,
  Banknote,
  Wallet,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { paymentService } from "@/services/paymentService";
import { PaymentTable } from "@/components/payments/PaymentTable";
import { PaymentFilterModal } from "@/components/payments/PaymentFilterModal";
import { PaymentTableSkeleton } from "@/components/payments/PaymentSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { Payment, PaymentFilterCriteria } from "@/types/payment";

interface PaymentsPageProps {
  onNavigate?: (path: string) => void;
}

export const PaymentsPage: React.FC<PaymentsPageProps> = ({ onNavigate }) => {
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

  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  const [filterCriteria, setFilterCriteria] = useState<PaymentFilterCriteria>({
    dateFrom: "",
    dateTo: "",
    method: "all",
    provider: "all",
    status: "all",
  });
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const loadPayments = useCallback(async () => {
    setIsLoading(true);
    setIsServerDown(false);
    try {
      const res = await paymentService.getAll();
      if (!res.isLive) {
        setIsServerDown(true);
      } else {
        setPayments(res.data);
      }
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadPayments();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadPayments]);

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      if (
        filterCriteria.method !== "all" &&
        p.payment_method !== filterCriteria.method
      ) {
        return false;
      }
      if (
        filterCriteria.provider !== "all" &&
        p.payment_provider !== filterCriteria.provider
      ) {
        return false;
      }
      if (
        filterCriteria.status !== "all" &&
        p.payment_status !== filterCriteria.status
      ) {
        return false;
      }

      const dateStr = (p.created_at || "").slice(0, 10);
      if (filterCriteria.dateFrom && dateStr < filterCriteria.dateFrom) {
        return false;
      }
      if (filterCriteria.dateTo && dateStr > filterCriteria.dateTo) {
        return false;
      }
      return true;
    });
  }, [payments, filterCriteria]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCriteria.dateFrom) count++;
    if (filterCriteria.dateTo) count++;
    if (filterCriteria.method !== "all") count++;
    if (filterCriteria.provider !== "all") count++;
    if (filterCriteria.status !== "all") count++;
    return count;
  }, [filterCriteria]);

  const stats = useMemo(() => {
    const total = payments.length;
    const paidList = payments.filter((p) => p.payment_status === "paid");
    const paidCount = paidList.length;
    const cashPaidCount = paidList.filter(
      (p) => p.payment_method === "cash",
    ).length;
    const totalCollected = paidList.reduce(
      (sum, p) => sum + (Number(p.paid_amount) || 0),
      0,
    );

    return { total, paidCount, cashPaidCount, totalCollected };
  }, [payments]);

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

  if (isLoading) {
    return <PaymentTableSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadPayments} />;
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span>{t.payments.breadcrumbModule}</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-foreground font-medium">{t.payments.title}</span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {t.payments.title}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            {t.payments.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadPayments()}
            title={t.payments.btnRefresh}
            className="p-2.5 rounded-xl border border-border bg-card hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleNavigate("/sales/payments/create")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs sm:text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{t.payments.btnCreate}</span>
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 backdrop-blur-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.payments.statTotalTransactions}
            </span>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">{stats.total}</div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 backdrop-blur-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.payments.statPaidCount}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.paidCount}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 backdrop-blur-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.payments.statCashPaidCount}
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Banknote className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {stats.cashPaidCount}
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-border/70 bg-card/80 backdrop-blur-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.payments.statTotalCollected}
            </span>
            <div className="w-8 h-8 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-xl font-bold text-foreground truncate">
            {formatCurrency(stats.totalCollected)}
          </div>
        </div>
      </div>

      {/* Table */}
      <PaymentTable
        payments={filteredPayments}
        onDetail={(payment) =>
          handleNavigate(`/sales/payments/detail/${payment.id_payment}`)
        }
        onDetailOrder={(salesOrderId) =>
          handleNavigate(`/sales/sales-orders/detail/${salesOrderId}`)
        }
        onOpenFilter={() => setIsFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
      />

      {/* Filter Modal */}
      <PaymentFilterModal
        isOpen={isFilterModalOpen}
        criteria={filterCriteria}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={(criteria) => setFilterCriteria(criteria)}
        onReset={() =>
          setFilterCriteria({
            dateFrom: "",
            dateTo: "",
            method: "all",
            provider: "all",
            status: "all",
          })
        }
      />
    </div>
  );
};
