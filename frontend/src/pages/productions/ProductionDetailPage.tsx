import React, { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  Play,
  CheckCircle2,
  XCircle,
  RefreshCw,
  AlertTriangle,
  Boxes,
  ChefHat,
  Warehouse,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { productionService } from "@/services/productionService";
import { userService } from "@/services/userService";
import {
  ProductionStatusModal,
  type TargetProductionStatus,
} from "@/components/productions/ProductionStatusModal";
import { ProductionDetailSkeleton } from "@/components/productions/ProductionSkeleton";
import { Server502 } from "@/components/common/Server502";
import type {
  Production,
  ProductionStatus,
  StockCheckResult,
} from "@/types/production";
import type { User } from "@/types/user";

interface ProductionDetailPageProps {
  productionId?: number;
  onNavigate?: (path: string) => void;
}

export const ProductionDetailPage: React.FC<ProductionDetailPageProps> = ({
  productionId,
  onNavigate,
}) => {
  const { t, currentLanguage } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const effectiveId = productionId ?? (id ? Number(id) : undefined);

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

  const [production, setProduction] = useState<Production | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [stockCheck, setStockCheck] = useState<StockCheckResult | null>(null);
  const [stockCheckError, setStockCheckError] = useState<string | null>(null);
  const [isCheckingStock, setIsCheckingStock] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);
  const [notFound, setNotFound] = useState(false);

  // Status modal
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [targetStatus, setTargetStatus] =
    useState<TargetProductionStatus | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusErrorMsg, setStatusErrorMsg] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const runStockCheck = useCallback(async (prodId: number) => {
    setIsCheckingStock(true);
    setStockCheckError(null);
    try {
      const res = await productionService.checkStockRequirement(prodId);
      if (res.isLive && res.data) {
        setStockCheck(res.data);
      } else if (res.error) {
        setStockCheckError(res.error);
      }
    } finally {
      setIsCheckingStock(false);
    }
  }, []);

  const loadDetail = useCallback(async () => {
    if (!effectiveId) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setIsServerDown(false);
    setNotFound(false);

    try {
      const [prodRes, userRes] = await Promise.all([
        productionService.getById(effectiveId),
        userService.getAll(),
      ]);

      if (!prodRes.isLive) {
        setIsServerDown(true);
        return;
      }
      if (prodRes.notFound || !prodRes.data) {
        setNotFound(true);
        return;
      }

      setProduction(prodRes.data);
      if (userRes.isLive) setUsers(userRes.data);

      await runStockCheck(effectiveId);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoading(false);
    }
  }, [effectiveId, runStockCheck]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadDetail();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDetail]);

  const formatDate = (isoString?: string) => {
    if (!isoString) return "—";
    try {
      const d = new Date(isoString);
      if (Number.isNaN(d.getTime()) || d.getFullYear() < 1900) return "—";
      return new Intl.DateTimeFormat(
        currentLanguage === "id" ? "id-ID" : "en-US",
        {
          dateStyle: "full",
          timeStyle: "medium",
        },
      ).format(d);
    } catch {
      return isoString;
    }
  };

  const getStatusBadge = (status: ProductionStatus | string) => {
    switch (status) {
      case "draft":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-muted text-muted-foreground border border-border">
            {t.productions.statusDraft}
          </span>
        );
      case "in_progress":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
            {t.productions.statusInProgress}
          </span>
        );
      case "completed":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            {t.productions.statusCompleted}
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-destructive/10 text-destructive border border-destructive/20">
            {t.productions.statusCancelled}
          </span>
        );
      default:
        return status;
    }
  };

  const handleConfirmStatusChange = async (userId: number) => {
    if (!production || !targetStatus) return;
    setIsUpdatingStatus(true);
    setStatusErrorMsg(null);
    try {
      await productionService.updateStatus(
        production.id_production,
        targetStatus,
        userId,
      );
      setStatusModalOpen(false);
      setTargetStatus(null);
      setToastMessage(t.productions.toastStatusSuccess);
      setTimeout(() => setToastMessage(null), 3500);
      await loadDetail();
    } catch (err) {
      setStatusErrorMsg(
        err instanceof Error ? err.message : t.productions.toastError,
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (isLoading) {
    return <ProductionDetailSkeleton />;
  }

  if (isServerDown) {
    return <Server502 onRetry={loadDetail} />;
  }

  if (notFound || !production) {
    return (
      <div className="max-w-5xl mx-auto space-y-4 py-8">
        <div className="p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs font-medium">
          {t.productions.notFoundDesc}
        </div>
        <button
          type="button"
          onClick={() => handleNavigate("/production/productions")}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          <span>{t.productions.btnBack}</span>
        </button>
      </div>
    );
  }

  const st = production.status_production;
  const prodName =
    production.Product?.prod_name || `Product #${production.product_id}`;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 animate-in fade-in duration-300">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border bg-emerald-600 text-white border-emerald-500 text-xs font-semibold animate-in slide-in-from-bottom-4 duration-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <button
          type="button"
          onClick={() => handleNavigate("/production/productions")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.common.production}
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => handleNavigate("/production/productions")}
          className="hover:text-foreground transition-colors cursor-pointer"
        >
          {t.productions.title}
        </button>
        <span>/</span>
        <span className="font-semibold text-foreground">
          {t.productions.detailTitle}
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {prodName}
            </h1>
            {getStatusBadge(st)}
          </div>
          <p className="text-xs font-mono text-muted-foreground mt-1">
            {t.productions.detailIdInfo
              .replace("{id}", String(production.id_production))
              .replace("{date}", formatDate(production.production_date))}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {st === "draft" && (
            <button
              type="button"
              onClick={() => {
                setStatusErrorMsg(null);
                setTargetStatus("in_progress");
                setStatusModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{t.productions.btnStartProgress}</span>
            </button>
          )}
          {(st === "draft" || st === "in_progress") && (
            <>
              <button
                type="button"
                onClick={() => {
                  setStatusErrorMsg(null);
                  setTargetStatus("completed");
                  setStatusModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t.productions.btnCompleteProduction}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStatusErrorMsg(null);
                  setTargetStatus("cancelled");
                  setStatusModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20 text-xs font-semibold transition-all cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>{t.productions.btnCancelProduction}</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => handleNavigate("/production/productions")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
            <span>{t.productions.btnBack}</span>
          </button>
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Batch Info */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 border-b border-border/50 pb-2">
            <ChefHat className="w-4 h-4 text-primary" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t.productions.sectionBatchInfo}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.productions.labelProduct}
              </span>
              <span className="font-semibold text-foreground">{prodName}</span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.productions.colQty}
              </span>
              <span className="text-base font-mono font-bold text-primary">
                {production.qty}{" "}
                <span className="text-xs font-sans font-semibold text-foreground">
                  {production.Unit?.unit_name ||
                    `Unit #${production.unit_id}`}
                </span>
              </span>
            </div>
          </div>

          <div className="text-xs">
            <span className="text-[11px] text-muted-foreground block mb-1">
              {t.productions.labelNotes}
            </span>
            <p className="text-foreground/90 whitespace-pre-line">
              {production.notes || "—"}
            </p>
          </div>
        </div>

        {/* Card 2: Location & Staff */}
        <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 border-b border-border/50 pb-2">
            <Warehouse className="w-4 h-4 text-primary" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t.productions.sectionLocationInfo}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.productions.labelOutlet}
              </span>
              <span className="font-semibold text-foreground">
                {production.Outlet?.outlet_name ||
                  `Outlet #${production.outlet_id}`}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.productions.labelWarehouse}
              </span>
              <span className="font-semibold text-foreground">
                {production.Warehouse?.wirehouse_name ||
                  `Warehouse #${production.warehouse_id}`}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.productions.colCreator}
              </span>
              <span className="font-medium text-foreground">
                {production.CreatedByUsr?.name ||
                  `User #${production.created_by}`}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t.productions.labelCompletedAt}
              </span>
              <span className="font-medium text-foreground">
                {formatDate(production.completed_at)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* BOM Stock Check Requirement Simulation */}
      <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/50 pb-3">
          <div className="flex items-center gap-2.5">
            <Boxes className="w-4 h-4 text-primary" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t.productions.sectionStockCheck}
            </h2>
            {stockCheck && (
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  stockCheck.can_produce
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                    : "bg-destructive/10 text-destructive border border-destructive/20"
                }`}
              >
                {stockCheck.can_produce
                  ? t.productions.canProduceBadge
                  : t.productions.cannotProduceBadge}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => runStockCheck(production.id_production)}
            disabled={isCheckingStock}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border/80 bg-background hover:bg-muted text-xs font-medium text-foreground transition-colors cursor-pointer disabled:opacity-50 self-start sm:self-auto"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isCheckingStock ? "animate-spin" : ""}`}
            />
            <span>{t.productions.btnRefreshCheck}</span>
          </button>
        </div>

        {isCheckingStock ? (
          <p className="text-xs text-muted-foreground py-3">
            {t.productions.loadingStockCheck}
          </p>
        ) : stockCheckError ? (
          <div className="flex items-start gap-2 p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{stockCheckError}</span>
          </div>
        ) : stockCheck && stockCheck.ingredients.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border/60 text-muted-foreground">
                  <th className="py-2.5 pr-4 font-semibold">
                    {t.productions.colIngredient}
                  </th>
                  <th className="py-2.5 pr-4 font-semibold">
                    {t.productions.colRequiredQty}
                  </th>
                  <th className="py-2.5 pr-4 font-semibold">
                    {t.productions.colAvailableQty}
                  </th>
                  <th className="py-2.5 pr-4 font-semibold">
                    {t.productions.colShortageQty}
                  </th>
                  <th className="py-2.5 font-semibold">
                    {t.productions.colSufficiency}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {stockCheck.ingredients.map((ing) => (
                  <tr key={ing.ingredient_id}>
                    <td className="py-2.5 pr-4 font-medium text-foreground">
                      {ing.ingre_name}
                    </td>
                    <td className="py-2.5 pr-4 font-mono font-semibold text-foreground">
                      {ing.required_qty.toFixed(2)} {ing.unit_name}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-foreground/80">
                      {ing.available_qty} {ing.unit_name}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-destructive font-semibold">
                      {ing.shortage_qty > 0
                        ? `${ing.shortage_qty.toFixed(2)} ${ing.unit_name}`
                        : "0"}
                    </td>
                    <td className="py-2.5">
                      {ing.is_sufficient ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          {t.productions.sufficientYes}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-destructive/10 text-destructive">
                          {t.productions.sufficientNo}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>

      {/* Status Modal */}
      <ProductionStatusModal
        isOpen={statusModalOpen}
        targetStatus={targetStatus}
        batchLabel={`Batch #${production.id_production} — ${prodName}`}
        users={users}
        isSubmitting={isUpdatingStatus}
        errorMsg={statusErrorMsg}
        onClose={() => {
          setStatusModalOpen(false);
          setTargetStatus(null);
          setStatusErrorMsg(null);
        }}
        onConfirm={handleConfirmStatusChange}
      />
    </div>
  );
};
