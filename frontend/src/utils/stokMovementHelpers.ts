import type { StokMovement } from '@/types/stokMovement';

export function parseDecimal(value: number | string | null | undefined): number {
  if (value === null || value === undefined || value === '') return 0;
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

export function formatMovementDateTime(
  dateStr: string | null | undefined,
  locale: 'id' | 'en',
): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString(locale === 'id' ? 'id-ID' : 'en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getMovementTypeBadgeClass(type: string): string {
  switch (type) {
    case 'in':
      return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
    case 'out':
      return 'bg-destructive/10 text-destructive border-destructive/20';
    case 'transfer':
      return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20';
    case 'adjustment':
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20';
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
}

export function getReferenceTypeLabel(
  refType: string,
  locale: 'id' | 'en',
): string {
  const labelsId: Record<string, string> = {
    good_receipt: 'Penerimaan Barang',
    stok_transfer: 'Stok Transfer',
    stok_adjusment: 'Stok Adjustment',
    stok_opname: 'Stok Opname',
    waste: 'Waste / Rusak',
    production: 'Produksi',
    sales_order: 'Penjualan',
  };

  const labelsEn: Record<string, string> = {
    good_receipt: 'Good Receipt',
    stok_transfer: 'Stock Transfer',
    stok_adjusment: 'Stock Adjustment',
    stok_opname: 'Stock Opname',
    waste: 'Waste',
    production: 'Production',
    sales_order: 'Sales Order',
  };

  const map = locale === 'id' ? labelsId : labelsEn;
  return map[refType] || refType || '-';
}

export function formatWarehouseRoute(mov: StokMovement): {
  fromLabel: string;
  toLabel: string;
} {
  const fromLabel = mov.WarehousesFrom?.wirehouse_name
    ? mov.WarehousesFrom.wirehouse_name
    : mov.wirehouse_from
      ? `#${mov.wirehouse_from}`
      : '—';

  const toLabel = mov.WarehousesTo?.wirehouse_name
    ? mov.WarehousesTo.wirehouse_name
    : mov.wirehouse_to
      ? `#${mov.wirehouse_to}`
      : '—';

  return { fromLabel, toLabel };
}
