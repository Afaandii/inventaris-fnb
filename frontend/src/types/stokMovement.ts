import type {
  StokBalanceIngredient,
  StokBalanceWirehouse,
} from '@/types/stokBalance';

export type MovementType = 'in' | 'out' | 'transfer' | 'adjustment';

export type ReferenceType =
  | 'good_receipt'
  | 'stok_transfer'
  | 'stok_adjusment'
  | 'stok_opname'
  | 'waste'
  | 'production'
  | 'sales_order';

export interface StokMovementUser {
  id_user: number;
  name: string;
  username: string;
  email?: string;
}

export interface StokMovement {
  id_stok_movement: number;
  wirehouse_from: number | null;
  wirehouse_to: number | null;
  ingredient_id: number;
  created_by: number;
  reference_id: number | null;
  reference_type: ReferenceType | string;
  movement_type: MovementType | string;
  movement_date: string;
  qty: number | string;
  unit_cost: number | string;
  remarks: string;
  notes: string;
  created_at: string;
  updated_at: string;
  Ingredient?: StokBalanceIngredient;
  WarehousesFrom?: StokBalanceWirehouse;
  WarehousesTo?: StokBalanceWirehouse;
  CreateBy?: StokMovementUser;
}

export interface StokMovementFilterCriteria {
  wirehouseId: number | 'all';
  ingredientId: number | 'all';
  movementType: MovementType | 'all';
  referenceType: ReferenceType | 'all';
  startDate: string;
  endDate: string;
}
