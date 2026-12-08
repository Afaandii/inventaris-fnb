import React from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { ProductVariant } from "@/types/productVariant";

interface ProductVariantDeleteDialogProps {
  isOpen: boolean;
  variant: ProductVariant | null;
  onClose: () => void;
  onConfirm: (variant: ProductVariant) => void;
  isDeleting?: boolean;
}

export const ProductVariantDeleteDialog: React.FC<
  ProductVariantDeleteDialogProps
> = ({ isOpen, variant, onClose, onConfirm, isDeleting = false }) => {
  const { t } = useTranslation();

  if (!isOpen || !variant) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      <div className="relative w-full max-w-md rounded-2xl border border-border/80 bg-popover text-popover-foreground p-6 shadow-2xl animate-in zoom-in-95 fade-in duration-200">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-destructive/10 text-destructive border border-destructive/20 shadow-xs">
            <AlertTriangle className="h-6 w-6" />
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold text-foreground">
              {t.productVariants.deleteTitle}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              {t.productVariants.deleteDesc}{" "}
              <span className="font-semibold text-foreground">
                {variant.variant_name}
              </span>
              ?
            </p>

            <div className="mt-3 rounded-xl border border-border/70 bg-muted/40 p-3">
              <div className="text-xs font-semibold text-foreground truncate">
                {variant.variant_name}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground font-mono">
                <span>{variant.variant_code}</span>
                {variant.Product?.prod_name && (
                  <>
                    <span>•</span>
                    <span className="font-sans">
                      {variant.Product.prod_name}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-amber-700 dark:text-amber-300 leading-relaxed">
              {t.productVariants.deleteCascadeWarning}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 rounded-xl border border-border/80 bg-card hover:bg-muted text-xs font-medium text-foreground transition-all disabled:opacity-50 cursor-pointer"
          >
            {t.productVariants.deleteCancel}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(variant)}
            disabled={isDeleting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xs font-semibold shadow-xs transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>
              {isDeleting
                ? t.productVariants.btnSaving
                : t.productVariants.deleteConfirm}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
