import type { Category } from '@/types/category';

export type ProductType = 'raw' | 'prepared' | 'finished';

export interface ProductVariantSummary {
  id_product_variant: number;
  product_id: number;
  variant_code: string;
  variant_name: string;
  sell_price: string | number;
  cost_price: string | number;
  barcode: string;
  is_available: boolean;
  is_active: boolean;
  created_at?: string;
}

export interface ProductOutletSummary {
  id_outlet: number;
  outlet_code?: string;
  outlet_name: string;
}

export interface ProductMenuItemSummary {
  id_menu_item: number;
  product_id: number;
  outlet_id: number;
  sort_order: number;
  is_available: boolean;
  Outlet?: ProductOutletSummary;
}

export interface ProductRecipeItemSummary {
  id_recipe_item: number;
  recipe_id: number;
  ingredient_id: number;
  unit_id: number;
  quantity: string | number;
  Ingredient?: {
    id_ingredient: number;
    ingre_name: string;
    ingre_code?: string;
  };
  Unit?: {
    id_unit: number;
    unit_name: string;
    short_name?: string;
  };
}

export interface ProductRecipeSummary {
  id_recipe: number;
  product_id: number;
  outlet_id: number;
  yield_qty: string | number;
  yield_unit: string;
  instruction?: string;
  recipe_version: string;
  notes?: string;
  is_active: boolean;
  RecipeItem?: ProductRecipeItemSummary[];
}

export interface Product {
  id_product: number;
  category_id: number;
  prod_code: string;
  prod_name: string;
  slug: string;
  sku: string;
  prod_type: ProductType;
  is_available: boolean;
  is_active: boolean;
  description: string;
  prod_thumbnail: string;
  created_at: string;
  updated_at: string;
  // Preloaded GORM relations (PascalCase from Go struct)
  Category?: Category;
  ProductVariant?: ProductVariantSummary[];
  MenuItem?: ProductMenuItemSummary[];
  Recipe?: ProductRecipeSummary[];
}

export interface ProductFormData {
  category_id: number;
  prod_name: string;
  sku: string;
  prod_type: ProductType;
  is_available: boolean;
  is_active: boolean;
  description: string;
  prod_thumbnail: string;
}

export interface ProductFilterCriteria {
  dateFrom: string;
  dateTo: string;
  categoryId: number | 'all';
  prodType: 'all' | ProductType;
  availability: 'all' | 'available' | 'unavailable';
  status: 'all' | 'active' | 'inactive';
}
