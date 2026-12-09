import type { Recipe } from '@/types/recipe';
import type { Ingredient, Unit } from '@/types/ingredient';

export interface RecipeItem {
  id_recipe_item: number;
  recipe_id: number;
  ingredient_id: number;
  unit_id: number;
  quantity: string | number;
  created_at: string;
  updated_at: string;
  // Preloaded GORM relations (PascalCase from Go struct)
  Recipe?: Recipe;
  Ingredient?: Ingredient;
  Unit?: Unit;
}

export interface RecipeItemCreateData {
  recipe_id: number;
  ingredient_id: number;
  unit_id: number;
  quantity: number;
}

export interface RecipeItemUpdateData {
  ingredient_id: number;
  unit_id: number;
  quantity: number;
}

export interface RecipeItemFilterCriteria {
  dateFrom: string;
  dateTo: string;
  recipeId: number | 'all';
  ingredientId: number | 'all';
  unitId: number | 'all';
}
