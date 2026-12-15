import type { PurchaseOrder, PurchaseItem } from '@/types/purchaseOrder';
import type { Wirehouse } from '@/types/wirehouse';
import type { User } from '@/types/user';
import type { Ingredient, Unit } from '@/types/ingredient';

export type GoodReceiptStatus =
  | 'draft'
  | 'received'
  | 'partial'
  | 'completed'
  | 'cancelled';

export interface GoodReceiptItem {
  id_good_receipt_item: number;
  good_receipt_id: number;
  purchase_item_id: number;
  ingredient_id: number;
  unit_id: number;
  ordered_qty: string | number;
  received_qty: string | number;
  accepted_qty: string | number;
  rejected_qty: string | number;
  unit_cost: string | number;
  batch_no: string;
  expiry_date: string;
  notes: string;
  created_at: string;
  updated_at: string;
  // Preloaded GORM relations (PascalCase)
  PurchaseItem?: PurchaseItem;
  Ingredient?: Ingredient;
  Unit?: Unit;
}

export interface GoodReceipt {
  id_good_receipt: number;
  purchase_id: number;
  warehouse_id: number;
  received_by: number;
  checked_by: number;
  receipt_number: string;
  received_date: string;
  supplier_invoice: string;
  status_receipt: GoodReceiptStatus;
  notes: string;
  created_at: string;
  updated_at: string;
  // Preloaded GORM relations (PascalCase)
  Purchase?: PurchaseOrder;
  Warehouse?: Wirehouse;
  ReceivedByUsr?: User;
  CheckedByUsr?: User;
  GoodReceiptItem?: GoodReceiptItem[];
}

export interface CreateGRItemInput {
  purchase_item_id: number;
  ingredient_id: number;
  unit_id: number;
  received_qty: number;
  accepted_qty: number;
  rejected_qty: number;
  unit_cost: number;
  batch_no: string;
  expiry_date?: string;
  notes: string;
}

export interface CreateGRData {
  purchase_id: number;
  warehouse_id: number;
  received_by: number;
  checked_by: number;
  supplier_invoice: string;
  notes: string;
  items: CreateGRItemInput[];
}

export interface GoodReceiptFilterCriteria {
  dateFrom: string;
  dateTo: string;
  purchaseId: number | 'all';
  warehouseId: number | 'all';
  status: 'all' | GoodReceiptStatus;
}
