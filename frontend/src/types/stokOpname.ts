import type {
  StokBalanceIngredient,
  StokBalanceWirehouse,
} from '@/types/stokBalance';
import type { StokMovementUser } from '@/types/stokMovement';
import type {
  StokAdjustmentOutlet,
  StokAdjustmentUnit,
} from '@/types/stokAdjustment';

export type OpnameStatus = 'draft' | 'approved' | 'completed';

export interface WarehouseStockSummary {
  ingredient_id: number;
  ingre_name: string;
  ingre_code: string;
  unit_id: number;
  unit_name: string;
  system_qty: number | string;
}

export interface StokOpnameItem {
  id_stok_opname_item: number;
  opname_id: number;
  ingredient_id: number;
  unit_id: number;
  system_qty: number | string;
  physical_qty: number | string;
  difference_qty: number | string;
  remarks: string;
  created_at: string;
  updated_at: string;
  Ingredient?: StokBalanceIngredient;
  Unit?: StokAdjustmentUnit;
}

export interface StokOpname {
  id_stok_opname: number;
  outlet_id: number;
  wirehouse_id: number;
  created_by: number;
  approved_by: number | null;
  opname_code: string;
  opname_date: string;
  approved_at: string | null;
  notes: string;
  status_opname: OpnameStatus | string;
  created_at: string;
  updated_at: string;
  Outlet?: StokAdjustmentOutlet;
  Wirehouse?: StokBalanceWirehouse;
  CreatedByOpnm?: StokMovementUser;
  ApprovedByOpnm?: StokMovementUser;
  StokOpnameItem?: StokOpnameItem[];
}

export interface CreateStokOpnameItemInput {
  ingredient_id: number;
  unit_id: number;
  physical_qty: number;
  remarks: string;
}

export interface CreateStokOpnameFormData {
  warehouse_id: number;
  created_by: number;
  notes: string;
  items: CreateStokOpnameItemInput[];
}

export interface UpdateStokOpnameStatusPayload {
  status: 'approved' | 'completed';
  approved_by: number;
}

export interface StokOpnameFilterCriteria {
  wirehouseId: number | 'all';
  status: OpnameStatus | 'all';
  dateFrom: string;
  dateTo: string;
}
