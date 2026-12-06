import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  Info,
  Warehouse,
  UserCheck,
  Search,
  Trash2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { stokOpnameService } from "@/services/stokOpnameService";
import { wirehouseService } from "@/services/wirehouseService";
import { userService } from "@/services/userService";
import { StokOpnameFormSkeleton } from "@/components/stokOpnames/StokOpnameSkeleton";
import { Server502 } from "@/components/common/Server502";
import type { Wirehouse } from "@/types/wirehouse";
import type { User } from "@/types/user";
import { parseDecimal } from "@/utils/stokMovementHelpers";

interface OpnameDraftRow {
  ingredient_id: number;
  ingre_code: string;
  ingre_name: string;
  unit_id: number;
  unit_name: string;
  system_qty: number;
  physical_qty: string;
  remarks: string;
}

interface StokOpnameFormPageProps {
  onNavigate?: (path: string) => void;
}

export const StokOpnameFormPage: React.FC<StokOpnameFormPageProps> = ({
  onNavigate,
}) => {
  const { t, currentLanguage } = useTranslation();
  const navigate = useNavigate();

  const handleNavigate = useCallback(
    (path: string, state?: unknown) => {
      if (state) {
        navigate(path, { state });
      } else if (onNavigate) {
        onNavigate(path);
      } else {
        navigate(path);
      }
    },
    [onNavigate, navigate],
  );

  const [wirehouses, setWirehouses] = useState<Wirehouse[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [isServerDown, setIsServerDown] = useState(false);

  const [warehouseId, setWarehouseId] = useState<number>(0);
  const [createdBy, setCreatedBy] = useState<number>(0);
  const [notes, setNotes] = useState<string>("");

  const [rows, setRows] = useState<OpnameDraftRow[]>([]);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [itemSearch, setItemSearch] = useState("");

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadMasterOptions = useCallback(async () => {
    setIsLoadingOptions(true);
    setIsServerDown(false);
    try {
      const [whRes, userRes] = await Promise.all([
        wirehouseService.getAll(),
        userService.getAll(),
      ]);

      if (!whRes.isLive) {
        setIsServerDown(true);
        return;
      }

      setWirehouses(whRes.data);
      setUsers(userRes.data);

      const firstActive =
        userRes.data.find((u) => u.is_active) ?? userRes.data[0];
      if (firstActive) setCreatedBy(firstActive.id_user);
    } catch {
      setIsServerDown(true);
    } finally {
      setIsLoadingOptions(false);
    }
  }, []);

  useEffect(() => {
    loadMasterOptions();
  }, [loadMasterOptions]);

  // Load summary-balance whenever warehouseId changes
  useEffect(() => {
    let active = true;
    const loadSummary = async () => {
      if (warehouseId <= 0) {
        setRows([]);
        return;
      }
      setIsLoadingSummary(true);
      const res = await stokOpnameService.getStockSummary(warehouseId);
      if (!active) return;

      if (res.isLive) {
        setRows(
          res.data.map((item) => {
            const sys = parseDecimal(item.system_qty);
            return {
              ingredient_id: item.ingredient_id,
              ingre_code: item.ingre_code,
              ingre_name: item.ingre_name,
              unit_id: item.unit_id,
              unit_name: item.unit_name,
              system_qty: sys,
              physical_qty: String(sys),
              remarks: "",
            };
          }),
        );
      } else {
        setRows([]);
      }
      setIsLoadingSummary(false);
    };

    loadSummary();
    return () => {
      active = false;
    };
  }, [warehouseId]);

  const filteredRows = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.ingre_name.toLowerCase().includes(q) ||
        r.ingre_code.toLowerCase().includes(q),
    );
  }, [rows, itemSearch]);

  const handleRowChange = (
    ingredientId: number,
    field: "physical_qty" | "remarks",
    value: string,
  ) => {
    setRows((prev) =>
      prev.map((r) =>
        r.ingredient_id === ingredientId ? { ...r, [field]: value } : r,
      ),
    );
  };

  const handleRemoveRow = (ingredientId: number) => {
    setRows((prev) => prev.filter((r) => r.ingredient_id !== ingredientId));
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (warehouseId <= 0) errs.warehouseId = t.stokOpnames.valWarehouseRequired;
    if (createdBy <= 0) errs.createdBy = t.stokOpnames.valUserRequired;
    if (rows.length === 0) errs.items = t.stokOpnames.valItemsRequired;

    rows.forEach((r) => {
      const val = Number(r.physical_qty);
      if (r.physical_qty === "" || !Number.isFinite(val) || val < 0) {
        errs[`row_${r.ingredient_id}`] = t.stokOpnames.valPhysicalQtyInvalid;
      }
    });

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await stokOpnameService.create({
        warehouse_id: warehouseId,
        created_by: createdBy,
        notes,
        items: rows.map((r) => ({
          ingredient_id: r.ingredient_id,
          unit_id: r.unit_id,
          physical_qty: Number(r.physical_qty),
          remarks: r.remarks,
        })),
      });

      handleNavigate("/inventory/stok-opnames", {
        toast: t.stokOpnames.toastCreateSuccess,
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : t.users.toastErrorNetwork,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingOptions) {
    return (
      <div className="space-y-6 pb-12 animate-in fade-in duration-300">
        <StokOpnameFormSkeleton />
      </div>
    );
  }

  if (isServerDown) {
    return <Server502 onRetry={loadMasterOptions} />;
  }

  return (
    <div className="space-y-6 pb-12 max-w-5xl animate-in fade-in duration-300">
      <div className="space-y-1">
        <button
          type="button"
          onClick={() => handleNavigate("/inventory/stok-opnames")}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.stokOpnames.btnBack}</span>
        </button>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {t.stokOpnames.formTitle}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          {t.stokOpnames.formSubtitle}
        </p>
      </div>

      {/* Info Banner */}
      <div className="flex items-start gap-3 p-4 rounded-2xl border border-blue-500/30 bg-blue-500/10 text-blue-800 dark:text-blue-300 text-xs">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold">{t.stokOpnames.formInfoTitle}</p>
          <p className="opacity-90">{t.stokOpnames.formInfoDesc}</p>
        </div>
      </div>

      {submitError && (
        <div className="flex items-start gap-3 p-4 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="font-medium">{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Header Card */}
        <div className="p-5 sm:p-6 rounded-2xl border border-border/70 bg-card/80 space-y-4 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Warehouse className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.stokOpnames.labelWarehouse}</span>
              </label>
              <select
                value={warehouseId}
                onChange={(e) => setWarehouseId(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value={0}>{t.stokOpnames.placeholderWarehouse}</option>
                {wirehouses.map((wh) => (
                  <option key={wh.id_wirehouse} value={wh.id_wirehouse}>
                    {wh.wirehouse_name} ({wh.wirehouse_code})
                  </option>
                ))}
              </select>
              {formErrors.warehouseId && (
                <p className="text-[11px] text-destructive">
                  {formErrors.warehouseId}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <UserCheck className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.stokOpnames.labelUser}</span>
              </label>
              <select
                value={createdBy}
                onChange={(e) => setCreatedBy(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value={0}>{t.stokOpnames.placeholderUser}</option>
                {users.map((u) => (
                  <option key={u.id_user} value={u.id_user}>
                    {u.name} (@{u.username})
                  </option>
                ))}
              </select>
              {formErrors.createdBy && (
                <p className="text-[11px] text-destructive">
                  {formErrors.createdBy}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground block">
              {t.stokOpnames.labelNotes}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.stokOpnames.placeholderNotes}
              className="w-full h-10 px-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>
        </div>

        {/* Summary Balance Count Table */}
        <div className="rounded-2xl border border-border/70 bg-card/80 overflow-hidden shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-b border-border/60">
            <h2 className="text-sm font-bold text-foreground">
              {t.stokOpnames.itemsSectionTitle} ({rows.length})
            </h2>

            {rows.length > 0 && (
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                  placeholder={t.stokOpnames.summarySearchPlaceholder}
                  className="w-full h-9 pl-8 pr-3 rounded-xl border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            )}
          </div>

          {warehouseId <= 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              {t.stokOpnames.emptySummary}
            </div>
          ) : isLoadingSummary ? (
            <div className="p-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t.stokOpnames.loadingSummary}</span>
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              {t.stokOpnames.emptyTitle}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 text-muted-foreground border-b border-border/60">
                  <tr>
                    <th className="py-3 px-4 font-semibold">
                      {t.stokOpnames.colItemIngredient}
                    </th>
                    <th className="py-3 px-4 font-semibold text-right">
                      {t.stokOpnames.colItemSystemQty}
                    </th>
                    <th className="py-3 px-4 font-semibold w-36">
                      {t.stokOpnames.colItemPhysicalQty}
                    </th>
                    <th className="py-3 px-4 font-semibold text-right">
                      {t.stokOpnames.colItemDiffQty}
                    </th>
                    <th className="py-3 px-4 font-semibold">
                      {t.stokOpnames.colItemRemarks}
                    </th>
                    <th className="py-3 px-4 w-12" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {filteredRows.map((row) => {
                    const phys = Number(row.physical_qty);
                    const diff = Number.isFinite(phys)
                      ? phys - row.system_qty
                      : 0;
                    return (
                      <tr key={row.ingredient_id} className="hover:bg-muted/20">
                        <td className="py-3 px-4">
                          <span className="font-semibold text-foreground block">
                            {row.ingre_name}
                          </span>
                          <span className="text-[11px] font-mono text-muted-foreground">
                            {row.ingre_code} • {row.unit_name}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-semibold tabular-nums text-foreground">
                          {row.system_qty.toLocaleString(
                            currentLanguage === "id" ? "id-ID" : "en-US",
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={row.physical_qty}
                            onChange={(e) =>
                              handleRowChange(
                                row.ingredient_id,
                                "physical_qty",
                                e.target.value,
                              )
                            }
                            className="w-full h-8 px-2.5 rounded-lg border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                          />
                          {formErrors[`row_${row.ingredient_id}`] && (
                            <p className="text-[10px] text-destructive mt-0.5">
                              {formErrors[`row_${row.ingredient_id}`]}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-bold tabular-nums">
                          <span
                            className={
                              diff > 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : diff < 0
                                  ? "text-destructive"
                                  : "text-muted-foreground"
                            }
                          >
                            {diff > 0 ? `+${diff}` : diff}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="text"
                            value={row.remarks}
                            onChange={(e) =>
                              handleRowChange(
                                row.ingredient_id,
                                "remarks",
                                e.target.value,
                              )
                            }
                            placeholder={t.stokOpnames.placeholderItemRemarks}
                            className="w-full h-8 px-2.5 rounded-lg border border-border/70 bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                          />
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(row.ingredient_id)}
                            className="flex items-center justify-center w-8 h-8 rounded-lg border border-border/70 bg-background hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                            aria-label="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {formErrors.items && (
            <p className="px-5 py-2 text-xs text-destructive">
              {formErrors.items}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 px-5 py-4 border-t border-border/60 bg-muted/10">
            <button
              type="button"
              onClick={() => handleNavigate("/inventory/stok-opnames")}
              className="px-4 py-2.5 rounded-xl border border-border/70 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
            >
              {t.stokOpnames.btnCancel}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || rows.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>
                {isSubmitting
                  ? t.stokOpnames.btnSubmitting
                  : t.stokOpnames.btnSubmit}
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
