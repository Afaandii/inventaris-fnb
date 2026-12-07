import React, { useMemo, useRef, useState, useEffect, useCallback } from "react";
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
  UtensilsCrossed,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { Product, ProductType } from "@/types/product";
import type { Category } from "@/types/category";

// eslint-disable-next-line react-hooks/rules-of-hooks
DataTable.use(DT);

interface ProductTableProps {
  products: Product[];
  categories: Category[];
  onDetail: (product: Product) => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
  onOpenFilter?: () => void;
  activeFilterCount?: number;
}

export const ProductTable: React.FC<ProductTableProps> = ({
  products,
  categories,
  onDetail,
  onEdit,
  onDelete,
  onOpenFilter,
  activeFilterCount = 0,
}) => {
  const { t } = useTranslation();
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

  const categoryMap = useMemo(() => {
    const map = new Map<number, string>();
    categories.forEach((c) => {
      map.set(c.id_category, c.category_name);
    });
    return map;
  }, [categories]);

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
  }, [products, searchQuery]);

  const getTypeBadge = useCallback((prodType: ProductType | string) => {
    switch (prodType) {
      case "raw":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            {t.products.typeRawShort}
          </span>
        );
      case "prepared":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
            {t.products.typePreparedShort}
          </span>
        );
      case "finished":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            {t.products.typeFinishedShort}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-muted text-muted-foreground">
            {prodType || "—"}
          </span>
        );
    }
  }, [t]);

  const mobileFilteredData = useMemo(() => {
    if (!searchQuery.trim()) return products;
    const q = searchQuery.toLowerCase().trim();
    return products.filter((p) => {
      const catName =
        p.Category?.category_name || categoryMap.get(p.category_id) || "";
      return (
        p.prod_name.toLowerCase().includes(q) ||
        p.prod_code.toLowerCase().includes(q) ||
        (p.sku || "").toLowerCase().includes(q) ||
        p.prod_type.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, categoryMap]);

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
        title: t.products.colProduct,
        data: "prod_name",
        className: "dt-left",
      },
      {
        title: t.products.colCategory,
        data: "category_id",
        className: "dt-left",
      },
      {
        title: t.products.colType,
        data: "prod_type",
        className: "dt-left",
      },
      {
        title: t.products.colRelations,
        data: null,
        orderable: false,
        searchable: false,
        className: "dt-left",
      },
      {
        title: t.products.colAvailability,
        data: "is_available",
        className: "dt-left",
      },
      {
        title: t.products.colStatus,
        data: "is_active",
        className: "dt-left",
      },
      {
        title: t.products.colAction,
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
      0: (_data: unknown, row: Product) => {
        const idx = products.findIndex((p) => p.id_product === row.id_product);
        return (
          <span className="font-mono text-xs font-medium text-muted-foreground">
            {idx >= 0 ? idx + 1 : 1}
          </span>
        );
      },

      1: (_data: unknown, row: Product) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          {row.prod_thumbnail ? (
            <img
              src={row.prod_thumbnail}
              alt={row.prod_name}
              className="w-9 h-9 rounded-xl object-cover border border-border/70 shrink-0 bg-muted"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <UtensilsCrossed className="w-4 h-4" />
            </div>
          )}
          <div className="min-w-0">
            <div className="font-semibold text-xs text-foreground truncate max-w-[210px]">
              {row.prod_name}
            </div>
            <div className="text-[11px] font-mono text-muted-foreground truncate">
              {row.prod_code}
              {row.sku ? ` • ${row.sku}` : ""}
            </div>
          </div>
        </div>
      ),

      2: (_data: unknown, row: Product) => {
        const catName =
          row.Category?.category_name || categoryMap.get(row.category_id);
        return (
          <span className="text-xs text-foreground/80 truncate max-w-[150px] inline-block">
            {catName || `Kategori #${row.category_id}`}
          </span>
        );
      },

      3: (_data: unknown, row: Product) => getTypeBadge(row.prod_type),

      4: (_data: unknown, row: Product) => {
        const variantCount = row.ProductVariant?.length ?? 0;
        const recipeCount = row.Recipe?.length ?? 0;
        const menuCount = row.MenuItem?.length ?? 0;
        return (
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span className="px-2 py-0.5 rounded-md bg-muted/60 border border-border/50 font-medium text-foreground/80">
              {variantCount} {t.products.variantCountLabel}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-muted/60 border border-border/50 font-medium text-foreground/80">
              {recipeCount} {t.products.recipeCountLabel}
            </span>
            <span className="hidden xl:inline-block px-2 py-0.5 rounded-md bg-muted/60 border border-border/50 font-medium text-foreground/80">
              {menuCount} {t.products.menuCountLabel}
            </span>
          </div>
        );
      },

      5: (_data: unknown, row: Product) =>
        row.is_available ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>{t.products.availableYes}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-normal text-amber-600 dark:text-amber-400">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>{t.products.availableNo}</span>
          </span>
        ),

      6: (_data: unknown, row: Product) =>
        row.is_active ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>{t.products.statusActive}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40" />
            <span>{t.products.statusInactive}</span>
          </span>
        ),

      7: (_data: unknown, row: Product) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onDetail(row)}
            title={t.products.detailTitle}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onEdit(row)}
            title={t.products.editProduct}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-amber-500 hover:bg-amber-500/10 transition-colors cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(row)}
            title={t.products.deleteTitle}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    };
  }, [t, products, categoryMap, getTypeBadge, onDetail, onEdit, onDelete]);

  return (
    <div className="rounded-2xl border border-border/70 bg-card/90 backdrop-blur-xs shadow-xs overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 sm:p-5 border-b border-border/60 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{t.products.showEntries}</span>
          <select
            value={pageSize}
            onChange={handlePageSizeChange}
            className="h-9 px-2.5 rounded-xl border border-border/80 bg-background text-xs font-medium text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <span>{t.products.entries}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder={t.products.searchPlaceholder}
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
      {products.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground">
            <UtensilsCrossed className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            {t.products.emptyTitle}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {t.products.emptyDesc}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop DataTable */}
          <div className="hidden md:block p-4 overflow-x-auto">
            <DataTable
              ref={dtRef}
              data={products}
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
                  info: `${t.products.showing} _START_ ${t.products.to} _END_ ${t.products.of} _TOTAL_ ${t.products.entries}`,
                  infoEmpty: "",
                  zeroRecords: t.products.emptyTitle,
                },
              }}
              className="display w-full text-left border-collapse"
            />
          </div>

          {/* Mobile Accordion Cards */}
          <div className="md:hidden divide-y divide-border/60">
            {paginatedMobileData.map((item) => {
              const isExpanded = expandedRows.has(item.id_product);
              const catName =
                item.Category?.category_name ||
                categoryMap.get(item.category_id) ||
                `Kategori #${item.category_id}`;

              return (
                <div key={item.id_product} className="p-4 space-y-3">
                  <div
                    onClick={() => toggleRow(item.id_product)}
                    className="flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                        <UtensilsCrossed className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">
                          {item.prod_name}
                        </div>
                        <div className="text-[11px] font-mono text-muted-foreground truncate">
                          {item.prod_code}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {getTypeBadge(item.prod_type)}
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
                          {t.products.colCategory}:
                        </span>
                        <span className="font-medium text-foreground">
                          {catName}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t.products.colAvailability}:
                        </span>
                        <span className="font-medium text-foreground">
                          {item.is_available
                            ? t.products.availableYes
                            : t.products.availableNo}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t.products.colStatus}:
                        </span>
                        <span className="font-medium text-foreground">
                          {item.is_active
                            ? t.products.statusActive
                            : t.products.statusInactive}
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

            {/* Mobile Pagination */}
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
