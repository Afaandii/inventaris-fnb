import React, {
  useMemo,
  useRef,
  useState,
  useEffect,
  useCallback,
} from "react";
import DataTable, { type DataTableRef } from "datatables.net-react";
import DT from "datatables.net-dt";
import "datatables.net-dt/css/dataTables.dataTables.css";
import {
  Eye,
  Pencil,
  Trash2,
  Search,
  Filter,
  ChevronDown,
  Layers,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { ProductVariant } from "@/types/productVariant";
import type { Product } from "@/types/product";

// eslint-disable-next-line react-hooks/rules-of-hooks
DataTable.use(DT);

interface ProductVariantTableProps {
  variants: ProductVariant[];
  products: Product[];
  onDetail: (variant: ProductVariant) => void;
  onEdit: (variant: ProductVariant) => void;
  onDelete: (variant: ProductVariant) => void;
  onOpenFilter?: () => void;
  activeFilterCount?: number;
}

export const ProductVariantTable: React.FC<ProductVariantTableProps> = ({
  variants,
  products,
  onDetail,
  onEdit,
  onDelete,
  onOpenFilter,
  activeFilterCount = 0,
}) => {
  const { t, currentLanguage } = useTranslation();
  const dtRef = useRef<DataTableRef>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [mobilePage, setMobilePage] = useState(1);
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  const toggleRow = (id: number) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const productMap = useMemo(() => {
    const map = new Map<number, Product>();
    products.forEach((p) => {
      map.set(p.id_product, p);
    });
    return map;
  }, [products]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    setMobilePage(1);
    dtRef.current?.dt()?.search(query).draw();
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const size = Number(e.target.value);
    setPageSize(size);
    setMobilePage(1);
    dtRef.current?.dt()?.page.len(size).draw();
  };

  useEffect(() => {
    if (searchQuery) {
      dtRef.current?.dt()?.search(searchQuery).draw();
    }
  }, [variants, searchQuery]);

  const formatCurrency = useCallback(
    (val: string | number) => {
      const num = typeof val === "string" ? parseFloat(val) : val;
      if (Number.isNaN(num)) return "—";
      return new Intl.NumberFormat(
        currentLanguage === "id" ? "id-ID" : "en-US",
        {
          style: "currency",
          currency: "IDR",
          maximumFractionDigits: 0,
        },
      ).format(num);
    },
    [currentLanguage],
  );

  const mobileFilteredData = useMemo(() => {
    if (!searchQuery.trim()) return variants;
    const q = searchQuery.toLowerCase().trim();
    return variants.filter((v) => {
      const prod = v.Product || productMap.get(v.product_id);
      return (
        v.variant_name.toLowerCase().includes(q) ||
        v.variant_code.toLowerCase().includes(q) ||
        (v.barcode || "").toLowerCase().includes(q) ||
        (prod?.prod_name || "").toLowerCase().includes(q) ||
        (prod?.prod_code || "").toLowerCase().includes(q)
      );
    });
  }, [variants, searchQuery, productMap]);

  const totalMobilePages = Math.max(
    1,
    Math.ceil(mobileFilteredData.length / pageSize),
  );
  const paginatedMobileData = useMemo(() => {
    const start = (mobilePage - 1) * pageSize;
    return mobileFilteredData.slice(start, start + pageSize);
  }, [mobileFilteredData, mobilePage, pageSize]);

  const columns = useMemo(() => {
    return [
      {
        title: "#",
        data: null,
        orderable: false,
        searchable: false,
        width: "44px",
        className: "dt-center",
      },
      {
        title: t.productVariants.colVariant,
        data: "variant_name",
        className: "dt-left",
      },
      {
        title: t.productVariants.colProduct,
        data: "product_id",
        className: "dt-left",
      },
      {
        title: t.productVariants.colSellPrice,
        data: "sell_price",
        className: "dt-left",
      },
      {
        title: t.productVariants.colCostPrice,
        data: "cost_price",
        className: "dt-left",
      },
      {
        title: t.productVariants.colAvailability,
        data: "is_available",
        className: "dt-left",
      },
      {
        title: t.productVariants.colStatus,
        data: "is_active",
        className: "dt-left",
      },
      {
        title: t.productVariants.colAction,
        data: null,
        orderable: false,
        searchable: false,
        width: "110px",
        className: "dt-right",
      },
    ];
  }, [t]);

  const slots = useMemo(() => {
    return {
      0: (_data: unknown, row: ProductVariant) => {
        const idx = variants.findIndex(
          (v) => v.id_product_variant === row.id_product_variant,
        );
        return (
          <span className="font-mono text-xs font-medium text-muted-foreground">
            {idx >= 0 ? idx + 1 : 1}
          </span>
        );
      },

      1: (_data: unknown, row: ProductVariant) => (
        <div className="min-w-[170px]">
          <div className="font-semibold text-xs text-foreground truncate max-w-[200px]">
            {row.variant_name}
          </div>
          <div className="text-[11px] font-mono text-muted-foreground truncate">
            {row.variant_code}
            {row.barcode ? ` • ${row.barcode}` : ""}
          </div>
        </div>
      ),

      2: (_data: unknown, row: ProductVariant) => {
        const prod = row.Product || productMap.get(row.product_id);
        return (
          <div className="min-w-[140px]">
            <div className="text-xs font-medium text-foreground/90 truncate max-w-[180px]">
              {prod?.prod_name || `Product #${row.product_id}`}
            </div>
            {prod?.prod_code && (
              <div className="text-[11px] font-mono text-muted-foreground">
                {prod.prod_code}
              </div>
            )}
          </div>
        );
      },

      3: (_data: unknown, row: ProductVariant) => (
        <span className="text-xs font-bold text-primary">
          {formatCurrency(row.sell_price)}
        </span>
      ),

      4: (_data: unknown, row: ProductVariant) => {
        const sell = Number(row.sell_price) || 0;
        const cost = Number(row.cost_price) || 0;
        const margin = sell - cost;
        return (
          <div className="text-xs">
            <div className="font-medium text-foreground/80">
              {formatCurrency(row.cost_price)}
            </div>
            <div
              className={`text-[10px] font-medium ${
                margin >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-destructive"
              }`}
            >
              {t.productVariants.marginLabel}: {formatCurrency(margin)}
            </div>
          </div>
        );
      },

      5: (_data: unknown, row: ProductVariant) =>
        row.is_available ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>{t.productVariants.availableYes}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-normal text-amber-600 dark:text-amber-400">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>{t.productVariants.availableNo}</span>
          </span>
        ),

      6: (_data: unknown, row: ProductVariant) =>
        row.is_active ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>{t.productVariants.statusActive}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40" />
            <span>{t.productVariants.statusInactive}</span>
          </span>
        ),

      7: (_data: unknown, row: ProductVariant) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onDetail(row)}
            title={t.productVariants.detailTitle}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onEdit(row)}
            title={t.productVariants.editVariant}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-amber-500 hover:bg-amber-500/10 transition-colors cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(row)}
            title={t.productVariants.deleteTitle}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    };
  }, [t, variants, productMap, formatCurrency, onDetail, onEdit, onDelete]);

  return (
    <div className="rounded-2xl border border-border/70 bg-card/90 backdrop-blur-xs shadow-xs overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 sm:p-5 border-b border-border/60 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{t.productVariants.showEntries}</span>
          <select
            value={pageSize}
            onChange={handlePageSizeChange}
            className="h-9 px-2.5 rounded-xl border border-border/80 bg-background text-xs font-medium text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <span>{t.productVariants.entries}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder={t.productVariants.searchPlaceholder}
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-border/80 bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
            />
          </div>

          {onOpenFilter && (
            <button
              type="button"
              onClick={onOpenFilter}
              className={`relative inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                activeFilterCount > 0
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border/80 bg-background text-foreground hover:bg-muted"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{t.common.filter}</span>
              {activeFilterCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                  {activeFilterCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {variants.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            {t.productVariants.emptyTitle}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {t.productVariants.emptyDesc}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop DataTable */}
          <div className="hidden md:block p-4 overflow-x-auto">
            <DataTable
              ref={dtRef}
              data={variants}
              columns={columns}
              slots={slots}
              options={{
                paging: true,
                pageLength: pageSize,
                searching: true,
                ordering: true,
                info: true,
                dom: "tip",
                language: {
                  info: `${t.productVariants.showing} _START_ ${t.productVariants.to} _END_ ${t.productVariants.of} _TOTAL_ ${t.productVariants.entries}`,
                  infoEmpty: "",
                  zeroRecords: t.productVariants.emptyTitle,
                },
              }}
              className="display w-full text-left border-collapse"
            />
          </div>

          {/* Mobile Accordion Cards */}
          <div className="md:hidden divide-y divide-border/60">
            {paginatedMobileData.map((item) => {
              const isExpanded = expandedRows.has(item.id_product_variant);
              const prod = item.Product || productMap.get(item.product_id);

              return (
                <div key={item.id_product_variant} className="p-4 space-y-3">
                  <div
                    onClick={() => toggleRow(item.id_product_variant)}
                    className="flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">
                          {item.variant_name}
                        </div>
                        <div className="text-[11px] font-mono text-muted-foreground truncate">
                          {item.variant_code}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold text-primary">
                        {formatCurrency(item.sell_price)}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-muted-foreground transition-transform ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-2 border-t border-border/40 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t.productVariants.colProduct}:
                        </span>
                        <span className="font-medium text-foreground">
                          {prod?.prod_name || `Product #${item.product_id}`}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t.productVariants.colCostPrice}:
                        </span>
                        <span className="font-medium text-foreground">
                          {formatCurrency(item.cost_price)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t.productVariants.colAvailability}:
                        </span>
                        <span className="font-medium text-foreground">
                          {item.is_available
                            ? t.productVariants.availableYes
                            : t.productVariants.availableNo}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t.productVariants.colStatus}:
                        </span>
                        <span className="font-medium text-foreground">
                          {item.is_active
                            ? t.productVariants.statusActive
                            : t.productVariants.statusInactive}
                        </span>
                      </div>

                      <div className="pt-2 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onDetail(item)}
                          className="px-3 py-1.5 rounded-lg border border-border/70 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                        >
                          Detail
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          className="px-3 py-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs font-medium text-amber-600 dark:text-amber-400 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item)}
                          className="px-3 py-1.5 rounded-lg border border-destructive/30 bg-destructive/10 text-xs font-medium text-destructive cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {totalMobilePages > 1 && (
              <div className="p-3 flex items-center justify-between text-xs text-muted-foreground">
                <button
                  type="button"
                  disabled={mobilePage <= 1}
                  onClick={() => setMobilePage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-border/70 disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <span>
                  {mobilePage} / {totalMobilePages}
                </span>
                <button
                  type="button"
                  disabled={mobilePage >= totalMobilePages}
                  onClick={() =>
                    setMobilePage((p) => Math.min(totalMobilePages, p + 1))
                  }
                  className="px-3 py-1.5 rounded-lg border border-border/70 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
