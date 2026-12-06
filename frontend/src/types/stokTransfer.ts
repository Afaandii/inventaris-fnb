import type {
  StokBalanceIngredient,
  StokBalanceWirehouse,
} from '@/types/stokBalance';
import type { StokMovementUser } from '@/types/stokMovement';
import type {
  StokAdjustmentOutlet,
  StokAdjustmentUnit,
} from '@/types/stokAdjustment';

export type TransferStatus = 'draft' | 'approved' | 'completed' | 'cancelled';

export interface StokTransferItem {
  id_stok_transfer_item: number;
  transfer_id: number;
  ingredient_id: number;
  unit_id: number;
  qty: number | string;
  remarks: string;
  created_at: string;
  updated_at: string;
  Ingredient?: StokBalanceIngredient;
  Unit?: StokAdjustmentUnit;
}

export interface StokTransfer {
  id_stok_transfer: number;
  outlet_id: number;
  warehouse_from: number;
  warehouse_to: number;
  created_by: number;
  approved_by: number | null;
  transfer_code: string;
  transfer_date: string;
  approved_at: string | null;
  notes: string;
  status_transfer: TransferStatus | string;
  Outlet?: StokAdjustmentOutlet;
  WarehousesFrom?: StokBalanceWirehouse;
  WarehousesTo?: StokBalanceWirehouse;
  CreatedByUsr?: StokMovementUser;
  ApprovedByUsr?: StokMovementUser;
  StokTransferItem?: StokTransferItem[];
}

export interface CreateStokTransferItemInput {
  ingredient_id: number;
  unit_id: number;
  qty: number;
  remarks: string;
}

export interface CreateStokTransferFormData {
  warehouse_from: number;
  warehouse_to: number;
  created_by: number;
  notes: string;
  items: CreateStokTransferItemInput[];
}

export interface UpdateStokTransferStatusPayload {
  status: 'approved' | 'completed' | 'cancelled';
  approved_by: number;
}

export interface StokTransferFilterCriteria {
  warehouseFrom: number | 'all';
  warehouseTo: number | 'all';
  status: TransferStatus | 'all';
  dateFrom: string;
  dateTo: string;
}
