import type { Product } from '@/types/product';
import type { Outlet } from '@/types/outlet';

export interface MenuItem {
  id_menu_item: number;
  product_id: number;
  outlet_id: number;
  sort_order: number;
  is_available: boolean;
  created_at: string;
  updated_at: string;
  // Preloaded GORM relations (PascalCase from Go struct)
  Product?: Product;
  Outlet?: Outlet;
}

export interface MenuItemFormData {
  product_id: number;
  outlet_id: number;
  sort_order: number;
  is_available: boolean;
}

export interface MenuItemFilterCriteria {
  dateFrom: string;
  dateTo: string;
  outletId: number | 'all';
  productId: number | 'all';
  availability: 'all' | 'available' | 'unavailable';
}
