import type {
  StokBalanceIngredient,
  StokBalanceWirehouse,
} from '@/types/stokBalance';
import type { StokMovementUser } from '@/types/stokMovement';

export interface StokAdjustmentOutlet {
  id_outlet: number;
  outlet_code: string;
  outlet_name: string;
}

export interface StokAdjustmentUnit {
  id_unit: number;
  unit_code: string;
  unit_name: string;
  short_name: string;
}

export interface StokAdjustment {
  id_stok_adjustment: number;
  outlet_id: number;
  ingredient_id: number;
  unit_id: number;
  wirehouse_id: number;
  created_by: number;
  qty: number | string;
  reason: string;
  adjustment_date: string;
  Outlet?: StokAdjustmentOutlet;
  Ingredient?: StokBalanceIngredient;
  Unit?: StokAdjustmentUnit;
  Wirehouse?: StokBalanceWirehouse;
  Users?: StokMovementUser;
}

export interface StokAdjustmentFormData {
  warehouse_id: number;
  ingredient_id: number;
  created_by: number;
  qty: number;
  reason: string;
}

export type AdjustmentDirectionFilter = 'all' | 'positive' | 'negative' | 'zero';

export interface StokAdjustmentFilterCriteria {
  wirehouseId: number | 'all';
  ingredientId: number | 'all';
  direction: AdjustmentDirectionFilter;
  dateFrom: string;
  dateTo: string;
}
