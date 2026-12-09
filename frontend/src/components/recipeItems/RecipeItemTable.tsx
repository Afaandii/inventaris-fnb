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
  Boxes,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { RecipeItem } from "@/types/recipeItem";
import type { Recipe } from "@/types/recipe";

// eslint-disable-next-line react-hooks/rules-of-hooks
DataTable.use(DT);

interface RecipeItemTableProps {
  items: RecipeItem[];
  recipes: Recipe[];
  onDetail: (item: RecipeItem) => void;
  onEdit: (item: RecipeItem) => void;
  onDelete: (item: RecipeItem) => void;
  onOpenFilter?: () => void;
  activeFilterCount?: number;
}

export const RecipeItemTable: React.FC<RecipeItemTableProps> = ({
  items,
  recipes,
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

  const recipeMap = useMemo(() => {
    const map = new Map<number, Recipe>();
    recipes.forEach((r) => map.set(r.id_recipe, r));
    return map;
  }, [recipes]);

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
  }, [items, searchQuery]);

  const mobileFilteredData = useMemo(() => {
    if (!searchQuery.trim()) return items;
    const q = searchQuery.toLowerCase().trim();
    return items.filter((item) => {
      const rec = recipeMap.get(item.recipe_id) || item.Recipe;
      const prodName = rec?.Product?.prod_name || "";
      const outletName = rec?.Outlet?.outlet_name || "";
      return (
        prodName.toLowerCase().includes(q) ||
        outletName.toLowerCase().includes(q) ||
        (rec?.recipe_version || "").toLowerCase().includes(q) ||
        (item.Ingredient?.ingre_name || "").toLowerCase().includes(q) ||
        (item.Ingredient?.ingre_code || "").toLowerCase().includes(q) ||
        (item.Unit?.unit_name || "").toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, recipeMap]);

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
        title: t.recipeItems.colRecipe,
        data: "recipe_id",
        className: "dt-left",
      },
      {
        title: t.recipeItems.colIngredient,
        data: "ingredient_id",
        className: "dt-left",
      },
      {
        title: t.recipeItems.colQuantity,
        data: "quantity",
        className: "dt-left",
      },
      {
        title: t.recipeItems.colUnit,
        data: "unit_id",
        className: "dt-left",
      },
      {
        title: t.recipeItems.colRecipeStatus,
        data: null,
        orderable: false,
        searchable: false,
        className: "dt-left",
      },
      {
        title: t.recipeItems.colAction,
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
      0: (_data: unknown, row: RecipeItem) => {
        const idx = items.findIndex(
          (i) => i.id_recipe_item === row.id_recipe_item,
        );
        return (
          <span className="font-mono text-xs font-medium text-muted-foreground">
            {idx >= 0 ? idx + 1 : 1}
          </span>
        );
      },

      1: (_data: unknown, row: RecipeItem) => {
        const rec = recipeMap.get(row.recipe_id) || row.Recipe;
        const prodName =
          rec?.Product?.prod_name || `Recipe #${row.recipe_id}`;
        const outletName =
          rec?.Outlet?.outlet_name ||
          (rec?.outlet_id ? `Outlet #${rec.outlet_id}` : "");
        return (
          <div className="min-w-[180px]">
            <div className="font-semibold text-xs text-foreground truncate max-w-[210px]">
              {prodName}
            </div>
            <div className="text-[11px] text-muted-foreground truncate">
              <span className="font-mono">
                {rec?.recipe_version || `#${row.recipe_id}`}
              </span>
              {outletName ? ` • ${outletName}` : ""}
            </div>
          </div>
        );
      },

      2: (_data: unknown, row: RecipeItem) => (
        <div className="min-w-[150px]">
          <div className="text-xs font-medium text-foreground truncate max-w-[190px]">
            {row.Ingredient?.ingre_name || `Ingredient #${row.ingredient_id}`}
          </div>
          {row.Ingredient?.ingre_code && (
            <div className="text-[11px] font-mono text-muted-foreground">
              {row.Ingredient.ingre_code}
            </div>
          )}
        </div>
      ),

      3: (_data: unknown, row: RecipeItem) => (
        <span className="text-xs font-mono font-bold text-primary">
          {row.quantity}
        </span>
      ),

      4: (_data: unknown, row: RecipeItem) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-muted/70 border border-border/60 text-foreground/85">
          {row.Unit?.unit_name || `Unit #${row.unit_id}`}{" "}
          {row.Unit?.short_name ? `(${row.Unit.short_name})` : ""}
        </span>
      ),

      5: (_data: unknown, row: RecipeItem) => {
        const rec = recipeMap.get(row.recipe_id) || row.Recipe;
        const isActive = rec?.is_active ?? false;
        return isActive ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>{t.recipeItems.statusActive}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40" />
            <span>{t.recipeItems.statusInactive}</span>
          </span>
        );
      },

      6: (_data: unknown, row: RecipeItem) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onDetail(row)}
            title={t.recipeItems.detailTitle}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onEdit(row)}
            title={t.recipeItems.editItem}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-amber-500 hover:bg-amber-500/10 transition-colors cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(row)}
            title={t.recipeItems.deleteTitle}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    };
  }, [t, items, recipeMap, onDetail, onEdit, onDelete]);

  return (
    <div className="rounded-2xl border border-border/70 bg-card/90 backdrop-blur-xs shadow-xs overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 sm:p-5 border-b border-border/60 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{t.recipeItems.showEntries}</span>
          <select
            value={pageSize}
            onChange={handlePageSizeChange}
            className="h-9 px-2.5 rounded-xl border border-border/80 bg-background text-xs font-medium text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <span>{t.recipeItems.entries}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder={t.recipeItems.searchPlaceholder}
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
      {items.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground">
            <Boxes className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            {t.recipeItems.emptyTitle}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {t.recipeItems.emptyDesc}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop DataTable */}
          <div className="hidden md:block p-4 overflow-x-auto">
            <DataTable
              ref={dtRef}
              data={items}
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
                  info: `${t.recipeItems.showing} _START_ ${t.recipeItems.to} _END_ ${t.recipeItems.of} _TOTAL_ ${t.recipeItems.entries}`,
                  infoEmpty: "",
                  zeroRecords: t.recipeItems.emptyTitle,
                },
              }}
              className="display w-full text-left border-collapse"
            />
          </div>

          {/* Mobile Accordion Cards */}
          <div className="md:hidden divide-y divide-border/60">
            {paginatedMobileData.map((item) => {
              const isExpanded = expandedRows.has(item.id_recipe_item);
              const rec = recipeMap.get(item.recipe_id) || item.Recipe;

              return (
                <div key={item.id_recipe_item} className="p-4 space-y-3">
                  <div
                    onClick={() => toggleRow(item.id_recipe_item)}
                    className="flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                        <Boxes className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">
                          {item.Ingredient?.ingre_name ||
                            `Ingredient #${item.ingredient_id}`}
                        </div>
                        <div className="text-[11px] font-mono text-primary truncate">
                          {item.quantity}{" "}
                          {item.Unit?.short_name ||
                            item.Unit?.unit_name ||
                            `Unit #${item.unit_id}`}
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
                          {t.recipeItems.colRecipe}:
                        </span>
                        <span className="font-medium text-foreground">
                          {rec?.Product?.prod_name ||
                            `Recipe #${item.recipe_id}`}{" "}
                          ({rec?.recipe_version || ""})
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          {t.recipeItems.colRecipeStatus}:
                        </span>
                        <span className="font-medium text-foreground">
                          {rec?.is_active
                            ? t.recipeItems.statusActive
                            : t.recipeItems.statusInactive}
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
