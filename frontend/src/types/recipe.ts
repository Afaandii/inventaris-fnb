import type { Product } from '@/types/product';
import type { Outlet } from '@/types/outlet';
import type { Ingredient, Unit } from '@/types/ingredient';

export interface RecipeItemDetail {
  id_recipe_item: number;
  recipe_id: number;
  ingredient_id: number;
  unit_id: number;
  quantity: string | number;
  created_at: string;
  updated_at: string;
  // Preloaded GORM relations (PascalCase from Go struct)
  Ingredient?: Ingredient;
  Unit?: Unit;
}

export interface Recipe {
  id_recipe: number;
  product_id: number;
  outlet_id: number;
  yield_qty: string | number;
  yield_unit: string;
  instruction: string;
  recipe_version: string;
  notes: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  // Preloaded GORM relations (PascalCase from Go struct)
  Product?: Product;
  Outlet?: Outlet;
  RecipeItem?: RecipeItemDetail[];
}

export interface CreateRecipeItemInput {
  ingredient_id: number;
  unit_id: number;
  quantity: number;
}

export interface RecipeFormData {
  product_id: number;
  outlet_id: number;
  yield_qty: number;
  yield_unit: string;
  instruction: string;
  recipe_version: string;
  notes: string;
  is_active: boolean;
  items?: CreateRecipeItemInput[];
}

export interface RecipeFilterCriteria {
  dateFrom: string;
  dateTo: string;
  productId: number | 'all';
  outletId: number | 'all';
  status: 'all' | 'active' | 'inactive';
}
