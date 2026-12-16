import type { OrderStatus, SalesOrder, SalesOrderItem } from '@/types/salesOrder';

export type { SalesOrderItem };

export interface SalesOrderItemWithOrder extends SalesOrderItem {
  SalesOrder?: SalesOrder;
}

export interface SalesOrderItemFilterCriteria {
  dateFrom: string;
  dateTo: string;
  salesOrderId: number | 'all';
  productId: number | 'all';
  orderStatus: 'all' | OrderStatus;
}
