import type {
  StokBalanceIngredient,
  StokBalanceWirehouse,
} from '@/types/stokBalance';
import type { StokMovementUser } from '@/types/stokMovement';
import type {
  StokAdjustmentOutlet,
  StokAdjustmentUnit,
} from '@/types/stokAdjustment';

export interface Waste {
  id_waste: number;
  outlet_id: number;
  ingredient_id: number;
  wirehouse_id: number;
  unit_id: number;
  created_by: number;
  qty: number | string;
  reason: string;
  waste_date: string;
  Outlet?: StokAdjustmentOutlet;
  Ingredient?: StokBalanceIngredient;
  Wirehouse?: StokBalanceWirehouse;
  Unit?: StokAdjustmentUnit;
  CreatedByWas?: StokMovementUser;
}

export interface WasteFormData {
  warehouse_id: number;
  ingredient_id: number;
  created_by: number;
  qty: number;
  reason: string;
}

export interface WasteFilterCriteria {
  wirehouseId: number | 'all';
  ingredientId: number | 'all';
  dateFrom: string;
  dateTo: string;
}
