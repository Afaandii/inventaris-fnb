import React, { useState } from "react";
import {
  X,
  Filter,
  RotateCcw,
  Check,
  Calendar,
  Layers,
  Tag,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { Category } from "@/types/category";
import type { ProductFilterCriteria, ProductType } from "@/types/product";

interface ProductFilterModalProps {
  isOpen: boolean;
  criteria: ProductFilterCriteria;
  categories: Category[];
  onClose: () => void;
  onApply: (criteria: ProductFilterCriteria) => void;
  onReset: () => void;
}

export const ProductFilterModal: React.FC<ProductFilterModalProps> = ({
  isOpen,
  criteria,
  categories,
  onClose,
  onApply,
  onReset,
}) => {
  if (!isOpen) return null;

  return (
    <ProductFilterModalContent
      criteria={criteria}
      categories={categories}
      onClose={onClose}
      onApply={onApply}
      onReset={onReset}
    />
  );
};

const ProductFilterModalContent: React.FC<
  Omit<ProductFilterModalProps, "isOpen">
> = ({ criteria, categories, onClose, onApply, onReset }) => {
  const { t } = useTranslation();

  const [dateFrom, setDateFrom] = useState(criteria.dateFrom || "");
  const [dateTo, setDateTo] = useState(criteria.dateTo || "");
  const [categoryId, setCategoryId] = useState<number | "all">(
    criteria.categoryId ?? "all",
  );
  const [prodType, setProdType] = useState<"all" | ProductType>(
    criteria.prodType ?? "all",
  );
  const [availability, setAvailability] = useState<
    "all" | "available" | "unavailable"
  >(criteria.availability ?? "all");
  const [status, setStatus] = useState<"all" | "active" | "inactive">(
    criteria.status ?? "all",
  );

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    onApply({
      dateFrom,
      dateTo,
      categoryId,
      prodType,
      availability,
      status,
    });
    onClose();
  };

  const handleReset = () => {
    setDateFrom("");
    setDateTo("");
    setCategoryId("all");
    setProdType("all");
    setAvailability("all");
    setStatus("all");
    onReset();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      <div className="relative w-full max-w-lg rounded-2xl border border-border/80 bg-popover text-popover-foreground shadow-2xl animate-in zoom-in-95 fade-in duration-200 overflow-hidden">
        <div className="flex items-center justify-between border-b border-border/70 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <Filter className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">
                {t.products.filterTitle}
              </h3>
              <p className="text-[11px] text-muted-foreground">
                {t.products.filterSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleApply} className="p-6 space-y-4">
          {/* Date Range */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
              <span>{t.products.filterDateRange}</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[11px] text-muted-foreground block mb-1">
                  {t.products.filterDateFrom}
                </span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <span className="text-[11px] text-muted-foreground block mb-1">
                  {t.products.filterDateTo}
                </span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>
          </div>

          {/* Category & Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.products.filterCategory}</span>
              </label>
              <select
                value={categoryId}
                onChange={(e) =>
                  setCategoryId(
                    e.target.value === "all" ? "all" : Number(e.target.value),
                  )
                }
                className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">{t.products.filterAllCategories}</option>
                {categories.map((cat) => (
                  <option key={cat.id_category} value={cat.id_category}>
                    {cat.category_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.products.filterType}</span>
              </label>
              <select
                value={prodType}
                onChange={(e) =>
                  setProdType(e.target.value as "all" | ProductType)
                }
                className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">{t.products.filterAllTypes}</option>
                <option value="raw">{t.products.typeRaw}</option>
                <option value="prepared">{t.products.typePrepared}</option>
                <option value="finished">{t.products.typeFinished}</option>
              </select>
            </div>
          </div>

          {/* Availability & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.products.filterAvailability}</span>
              </label>
              <select
                value={availability}
                onChange={(e) =>
                  setAvailability(
                    e.target.value as "all" | "available" | "unavailable",
                  )
                }
                className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">{t.products.filterAllAvailability}</option>
                <option value="available">{t.products.availableYes}</option>
                <option value="unavailable">{t.products.availableNo}</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{t.products.filterStatus}</span>
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "all" | "active" | "inactive")
                }
                className="w-full h-9 px-3 rounded-xl border border-border/80 bg-background text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
              >
                <option value="all">{t.products.filterAllStatus}</option>
                <option value="active">{t.products.statusActive}</option>
                <option value="inactive">{t.products.statusInactive}</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border/80 bg-card hover:bg-muted text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.products.filterReset}</span>
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{t.products.filterApply}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
