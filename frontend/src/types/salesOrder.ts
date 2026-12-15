import type { Outlet } from '@/types/outlet';
import type { User } from '@/types/user';
import type { ProductVariant } from '@/types/productVariant';

export type OrderType = 'dine_in' | 'takeaway';

export type OrderStatus =
  | 'draft'
  | 'confirmed'
  | 'processing'
  | 'ready'
  | 'completed'
  | 'cancelled';

export type OrderPaymentStatus =
  | 'unpaid'
  | 'partial'
  | 'paid'
  | 'refunded'
  | 'cancelled';

export type TableStatus = 'available' | 'occupied' | 'reserved' | 'maintenance';

export interface DiningTable {
  id_dining_table: number;
  outlet_id: number;
  name: string;
  capacity: number;
  status_table: TableStatus | string;
}

export interface PaymentSummary {
  id_payment: number;
  sales_order_id: number;
  payment_code: string;
  payment_method: string;
  paid_amount: string | number;
  payment_status: string;
  created_at: string;
}

export interface SalesOrderItem {
  id_sales_order_item: number;
  sales_order_id: number;
  product_variant_id: number;
  qty: number;
  unit_price: string | number;
  discount_amount: string | number;
  total_amount: string | number;
  notes: string;
  created_at: string;
  ProductVariant?: ProductVariant;
}

export interface SalesOrder {
  id_sales_order: number;
  outlet_id: number;
  table_id: number;
  cashier_id: number;
  order_number: string;
  order_type: OrderType;
  order_date: string;
  customer_name: string;
  queue_number: string;
  service_charge: string | number;
  status_order: OrderStatus;
  subtotal: string | number;
  discount_amount: string | number;
  tax_amount: string | number;
  total_amount: string | number;
  payment_status: OrderPaymentStatus;
  notes: string;
  created_at: string;
  // Preloaded GORM relations (PascalCase from Go struct)
  Outlet?: Outlet;
  Table?: DiningTable;
  Cashier?: User;
  Payment?: PaymentSummary[];
  SalesOrderItem?: SalesOrderItem[];
}

export interface CreateSalesOrderItemInput {
  product_variant_id: number;
  quantity: number;
  discount_amount?: number;
  notes?: string;
}

export interface CreateSalesOrderData {
  outlet_id: number;
  table_id?: number;
  cashier_id: number;
  order_type: OrderType;
  customer_name?: string;
  discount_amount?: number;
  tax_amount?: number;
  service_charge?: number;
  notes?: string;
  items: CreateSalesOrderItemInput[];
}

export interface SalesOrderFilterCriteria {
  dateFrom: string;
  dateTo: string;
  outletId: number | 'all';
  orderType: 'all' | OrderType;
  status: 'all' | OrderStatus;
  paymentStatus: 'all' | OrderPaymentStatus;
}
