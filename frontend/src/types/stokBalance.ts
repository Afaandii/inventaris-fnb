export interface StokBalanceIngredient {
  id_ingredient: number;
  category_id: number;
  unit_id: number;
  ingre_code: string;
  ingre_name: string;
  min_stok: number | string;
  max_stok: number | string | null;
  cost_price: number | string;
  average_cost: number | string;
  is_perishable: boolean;
  shelf_life_day: number | null;
  status: string;
  is_active: boolean;
}

export interface StokBalanceWirehouse {
  id_wirehouse: number;
  outlet_id: number;
  wirehouse_code: string;
  wirehouse_name: string;
  type: string;
  status: string;
}

export interface StokBalance {
  id_stok_balance: number;
  ingredient_id: number;
  wirehouse_id: number;
  available_qty: number;
  reserved_qty: number;
  batch_no: string;
  expire_date: string | null;
  created_at: string;
  updated_at: string;
  Ingredient?: StokBalanceIngredient;
  Wirehouse?: StokBalanceWirehouse;
}

export interface StokMovementBrief {
  id_stok_movement: number;
  wirehouse_from: number | null;
  wirehouse_to: number | null;
  ingredient_id: number;
  created_by: number;
  reference_id: number | null;
  reference_type: string;
  movement_type: 'in' | 'out' | 'transfer' | 'adjustment' | string;
  movement_date: string;
  qty: number | string;
  unit_cost: number | string;
  remarks: string;
  notes: string;
  WarehousesFrom?: StokBalanceWirehouse;
  WarehousesTo?: StokBalanceWirehouse;
  CreateBy?: {
    id_user: number;
    name: string;
    username: string;
  };
}

export type StokBalanceStockStatusFilter =
  | 'all'
  | 'safe'
  | 'low'
  | 'empty'
  | 'has_reserved';

export type StokBalanceExpiryStatusFilter =
  | 'all'
  | 'valid'
  | 'expiring_soon'
  | 'expired'
  | 'no_expiry';

export interface StokBalanceFilterCriteria {
  wirehouseId: number | 'all';
  ingredientId: number | 'all';
  stockStatus: StokBalanceStockStatusFilter;
  expiryStatus: StokBalanceExpiryStatusFilter;
}
