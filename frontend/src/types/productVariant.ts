import type { Product } from '@/types/product';

export interface ProductVariant {
  id_product_variant: number;
  product_id: number;
  variant_code: string;
  variant_name: string;
  sell_price: string | number;
  cost_price: string | number;
  barcode: string;
  is_available: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  // Preloaded GORM relation (PascalCase from Go struct)
  Product?: Product;
}

export interface ProductVariantFormData {
  product_id: number;
  variant_name: string;
  sell_price: number;
  cost_price: number;
  barcode: string;
  is_available: boolean;
  is_active: boolean;
}

export interface ProductVariantFilterCriteria {
  dateFrom: string;
  dateTo: string;
  productId: number | 'all';
  availability: 'all' | 'available' | 'unavailable';
  status: 'all' | 'active' | 'inactive';
}
