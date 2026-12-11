import type { Outlet } from '@/types/outlet';
import type { Supplier, Ingredient, Unit } from '@/types/ingredient';
import type { Wirehouse } from '@/types/wirehouse';
import type { User } from '@/types/user';

export type PurchaseStatus =
  | 'draft'
  | 'pending'
  | 'approved'
  | 'partially_received'
  | 'completed'
  | 'rejected'
  | 'cancelled';

export interface PurchaseItem {
  id_purchase_item: number;
  purchase_id: number;
  ingredient_id: number;
  unit_id: number;
  qty: number;
  unit_price: string | number;
  total_price: string | number;
  created_at: string;
  updated_at: string;
  Ingredient?: Ingredient;
  Unit?: Unit;
}

export interface PurchaseOrder {
  id_purchase: number;
  outlet_id: number;
  supplier_id: number;
  warehouse_id: number;
  created_by: number;
  approved_by: number;
  purchase_code: string;
  po_number: string;
  total_amount: string | number;
  approved_at: string;
  expected_date: string;
  received_date: string;
  notes: string;
  status_purchase: PurchaseStatus;
  order_date: string;
  // Preloaded GORM relations (PascalCase from Go struct; note 'Oulet' matches Go field name)
  Oulet?: Outlet;
  Supplier?: Supplier;
  Warehouse?: Wirehouse;
  CreatedByUsr?: User;
  ApprovedByUsr?: User;
  PurchaseItem?: PurchaseItem[];
}

export interface CreatePOItemInput {
  ingredient_id: number;
  unit_id: number;
  qty: number;
  unit_price: number;
}

export interface CreatePOData {
  supplier_id: number;
  warehouse_id: number;
  created_by: number;
  expected_date?: string;
  notes: string;
  items: CreatePOItemInput[];
}

export interface PurchaseOrderFilterCriteria {
  dateFrom: string;
  dateTo: string;
  supplierId: number | 'all';
  warehouseId: number | 'all';
  status: 'all' | PurchaseStatus;
}
