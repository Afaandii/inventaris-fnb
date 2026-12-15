import type { SalesOrder } from '@/types/salesOrder';

export type PaymentMethod =
  | 'cash'
  | 'card'
  | 'qris'
  | 'bank_transfer'
  | 'debit_card'
  | 'credit_card'
  | 'e_wallet';

export type PaymentProvider =
  | 'manual'
  | 'midtrans'
  | 'xendit'
  | 'tripay'
  | 'doku';

export type PaymentStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'refunded';

export interface Payment {
  id_payment: number;
  sales_order_id: number;
  payment_code: string;
  payment_method: PaymentMethod;
  paid_amount: string | number;
  cash_received: string | number;
  reference_number: string;
  payment_reference: string;
  change_amount: string | number;
  payment_provider: PaymentProvider | string;
  payment_status: PaymentStatus;
  created_at: string;
  // Preloaded GORM relation (PascalCase from Go struct)
  SalesOrder?: SalesOrder;
}

export interface CreatePaymentData {
  sales_order_id: number;
  payment_method: PaymentMethod;
  paid_amount: number;
  cash_received?: number;
  reference_number?: string;
  payment_reference?: string;
  payment_provider?: PaymentProvider;
  payment_status?: PaymentStatus;
}

export interface PaymentFilterCriteria {
  dateFrom: string;
  dateTo: string;
  method: 'all' | PaymentMethod;
  provider: 'all' | PaymentProvider;
  status: 'all' | PaymentStatus;
}
