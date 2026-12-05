import type { StokBalance } from '@/types/stokBalance';

export type ExpiryStatus = 'expired' | 'expiring_soon' | 'valid' | 'no_expiry';
export type StockLevelStatus = 'empty' | 'low' | 'safe';

export interface ExpiryMeta {
  status: ExpiryStatus;
  diffDays: number | null;
}

/**
 * Computes FEFO expiry status relative to today (local date).
 * Expiring soon threshold is <= 7 days.
 */
export function getExpiryMeta(expireDate: string | null): ExpiryMeta {
  if (!expireDate) {
    return { status: 'no_expiry', diffDays: null };
  }

  const parsed = new Date(expireDate);
  if (Number.isNaN(parsed.getTime())) {
    return { status: 'no_expiry', diffDays: null };
  }

  const today = new Date();
  const todayMidnight = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  ).getTime();
  const expMidnight = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate(),
  ).getTime();

  const diffDays = Math.round(
    (expMidnight - todayMidnight) / (1000 * 60 * 60 * 24),
  );

  if (diffDays < 0) {
    return { status: 'expired', diffDays };
  }
  if (diffDays <= 7) {
    return { status: 'expiring_soon', diffDays };
  }
  return { status: 'valid', diffDays };
}

/**
 * Evaluates stock level against ingredient min_stok threshold.
 */
export function getStockLevelStatus(item: StokBalance): StockLevelStatus {
  if (item.available_qty <= 0) {
    return 'empty';
  }
  const minStok = Number(item.Ingredient?.min_stok ?? 0);
  if (minStok > 0 && item.available_qty <= minStok) {
    return 'low';
  }
  return 'safe';
}

export function formatShortDate(
  dateStr: string | null,
  locale: 'id' | 'en',
): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
