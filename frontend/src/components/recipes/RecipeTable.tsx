import React, { useMemo, useRef, useState, useEffect } from "react";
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
  ChefHat,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { Recipe } from "@/types/recipe";
import type { Product } from "@/types/product";
import type { Outlet } from "@/types/outlet";

// eslint-disable-next-line react-hooks/rules-of-hooks
DataTable.use(DT);

interface RecipeTableProps {
  recipes: Recipe[];
  products: Product[];
  outlets: Outlet[];
  onDetail: (recipe: Recipe) => void;
  onEdit: (recipe: Recipe) => void;
  onDelete: (recipe: Recipe) => void;
  onOpenFilter?: () => void;
  activeFilterCount?: number;
}

export const RecipeTable: React.FC<RecipeTableProps> = ({
  recipes,
  products,
  outlets,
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

  const productMap = useMemo(() => {
    const map = new Map<number, Product>();
    products.forEach((p) => map.set(p.id_product, p));
    return map;
  }, [products]);

  const outletMap = useMemo(() => {
    const map = new Map<number, Outlet>();
    outlets.forEach((o) => map.set(o.id_outlet, o));
    return map;
  }, [outlets]);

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
  }, [recipes, searchQuery]);

  const mobileFilteredData = useMemo(() => {
    if (!searchQuery.trim()) return recipes;
    const q = searchQuery.toLowerCase().trim();
    return recipes.filter((r) => {
      const prod = r.Product || productMap.get(r.product_id);
      const outlet = r.Outlet || outletMap.get(r.outlet_id);
      return (
        (prod?.prod_name || "").toLowerCase().includes(q) ||
        (prod?.prod_code || "").toLowerCase().includes(q) ||
        (outlet?.outlet_name || "").toLowerCase().includes(q) ||
        (r.recipe_version || "").toLowerCase().includes(q) ||
        (r.yield_unit || "").toLowerCase().includes(q)
      );
    });
  }, [recipes, searchQuery, productMap, outletMap]);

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
        title: t.recipes.colProductVersion,
        data: "recipe_version",
        className: "dt-left",
      },
      {
        title: t.recipes.colOutlet,
        data: "outlet_id",
        className: "dt-left",
      },
      {
        title: t.recipes.colYield,
        data: "yield_qty",
        className: "dt-left",
      },
      {
        title: t.recipes.colItemsCount,
        data: null,
        orderable: false,
        searchable: false,
        className: "dt-left",
      },
      {
        title: t.recipes.colStatus,
        data: "is_active",
        className: "dt-left",
      },
      {
        title: t.recipes.colAction,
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
      0: (_data: unknown, row: Recipe) => {
        const idx = recipes.findIndex((r) => r.id_recipe === row.id_recipe);
        return (
          <span className="font-mono text-xs font-medium text-muted-foreground">
            {idx >= 0 ? idx + 1 : 1}
          </span>
        );
      },

      1: (_data: unknown, row: Recipe) => {
        const prod = row.Product || productMap.get(row.product_id);
        return (
          <div className="min-w-[180px]">
            <div className="font-semibold text-xs text-foreground truncate max-w-[210px]">
              {prod?.prod_name || `Product #${row.product_id}`}
            </div>
            <div className="text-[11px] font-mono text-muted-foreground">
              {row.recipe_version || `Recipe #${row.id_recipe}`}
              {prod?.prod_code ? ` • ${prod.prod_code}` : ""}
            </div>
          </div>
        );
      },

      2: (_data: unknown, row: Recipe) => {
        const outlet = row.Outlet || outletMap.get(row.outlet_id);
        return (
          <span className="text-xs text-foreground/85 truncate max-w-[160px] inline-block">
            {outlet?.outlet_name || `Outlet #${row.outlet_id}`}
          </span>
        );
      },

      3: (_data: unknown, row: Recipe) => (
        <span className="text-xs font-semibold text-foreground">
          {row.yield_qty} {row.yield_unit}
        </span>
      ),

      4: (_data: unknown, row: Recipe) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-muted/70 border border-border/60 text-foreground/80">
          {row.RecipeItem?.length ?? 0} {t.recipes.itemsLabel}
        </span>
      ),

      5: (_data: unknown, row: Recipe) =>
        row.is_active ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>{t.recipes.statusActive}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40" />
            <span>{t.recipes.statusInactive}</span>
          </span>
        ),

      6: (_data: unknown, row: Recipe) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onDetail(row)}
            title={t.recipes.detailTitle}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onEdit(row)}
            title={t.recipes.editRecipe}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-amber-500 hover:bg-amber-500/10 transition-colors cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(row)}
            title={t.recipes.deleteTitle}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    };
  }, [t, recipes, productMap, outletMap, onDetail, onEdit, onDelete]);

  return (
    <div className="rounded-2xl border border-border/70 bg-card/90 backdrop-blur-xs shadow-xs overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 sm:p-5 border-b border-border/60 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{t.recipes.showEntries}</span>
          <select
            value={pageSize}
            onChange={handlePageSizeChange}
            className="h-9 px-2.5 rounded-xl border border-border/80 bg-background text-xs font-medium text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <span>{t.recipes.entries}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder={t.recipes.searchPlaceholder}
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
      {recipes.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground">
            <ChefHat className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            {t.recipes.emptyTitle}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {t.recipes.emptyDesc}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop DataTable */}
          <div className="hidden md:block p-4 overflow-x-auto">
            <DataTable
              ref={dtRef}
              data={recipes}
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
                  info: `${t.recipes.showing} _START_ ${t.recipes.to} _END_ ${t.recipes.of} _TOTAL_ ${t.recipes.entries}`,
                  infoEmpty: "",
                  zeroRecords: t.recipes.emptyTitle,
                },
              }}
              className="display w-full text-left border-collapse"
            />
          </div>

          {/* Mobile Accordion Cards */}
          <div className="md:hidden divide-y divide-border/60">
            {paginatedMobileData.map((item) => {
              const isExpanded = expandedRows.has(item.id_recipe);
              const prod = item.Product || productMap.get(item.product_id);
              const outlet = item.Outlet || outletMap.get(item.outlet_id);

              return (
                <div key={item.id_recipe} className="p-4 space-y-3">
                  <div
                    onClick={() => toggleRow(item.id_recipe)}
                    className="flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                        <ChefHat className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">
                          {prod?.prod_name || `Product #${item.product_id}`}
                        </div>
                        <div className="text-[11px] font-mono text-muted-foreground truncate">
                          {item.recipe_version} • {item.yield_qty}{" "}
                          {item.yield_unit}
                        </div>
                      </div>
                    </div>

                    <ChevronDown
                      className={`w-4 h-4 text-muted-foreground transition-transform shrink-0 ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </div>

                  {isExpanded && (
                    <div className="pt-2 border-t border-border/40 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t.recipes.colOutlet}:
                        </span>
                        <span className="font-medium text-foreground">
                          {outlet?.outlet_name || `Outlet #${item.outlet_id}`}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t.recipes.colItemsCount}:
                        </span>
                        <span className="font-medium text-foreground">
                          {item.RecipeItem?.length ?? 0} {t.recipes.itemsLabel}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t.recipes.colStatus}:
                        </span>
                        <span className="font-medium text-foreground">
                          {item.is_active
                            ? t.recipes.statusActive
                            : t.recipes.statusInactive}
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
