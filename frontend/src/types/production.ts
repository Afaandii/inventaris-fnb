import type { Outlet } from '@/types/outlet';
import type { Wirehouse } from '@/types/wirehouse';
import type { Unit } from '@/types/ingredient';
import type { User } from '@/types/user';
import type { Product } from '@/types/product';

export type ProductionStatus =
  | 'draft'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface Production {
  id_production: number;
  outlet_id: number;
  warehouse_id: number;
  unit_id: number;
  created_by: number;
  product_id: number;
  qty: string | number;
  status_production: ProductionStatus;
  production_date: string;
  notes: string;
  completed_at: string;
  // Preloaded GORM relations (PascalCase from Go struct)
  Outlet?: Outlet;
  Warehouse?: Wirehouse;
  Unit?: Unit;
  CreatedByUsr?: User;
  Product?: Product;
}

export interface CreateProductionData {
  outlet_id: number;
  warehouse_id: number;
  unit_id: number;
  created_by: number;
  product_id: number;
  qty: number;
  production_date?: string;
  notes: string;
}

export interface IngredientCheckDetail {
  ingredient_id: number;
  ingre_name: string;
  unit_id: number;
  unit_name: string;
  required_qty: number;
  available_qty: number;
  shortage_qty: number;
  is_sufficient: boolean;
}

export interface StockCheckResult {
  production_id: number;
  product_id: number;
  product_name: string;
  prod_qty: number;
  can_produce: boolean;
  ingredients: IngredientCheckDetail[];
}

export interface ProductionFilterCriteria {
  dateFrom: string;
  dateTo: string;
  productId: number | 'all';
  warehouseId: number | 'all';
  outletId: number | 'all';
  status: 'all' | ProductionStatus;
}
