import { parseDecimal } from '@/utils/stokMovementHelpers';

export type AdjustmentDirection = 'positive' | 'negative' | 'zero';

export function getAdjustmentDirection(
  qtyDiff: number | string | null | undefined,
): AdjustmentDirection {
  const val = parseDecimal(qtyDiff);
  if (val > 0) return 'positive';
  if (val < 0) return 'negative';
  return 'zero';
}

export function getAdjustmentBadgeClass(direction: AdjustmentDirection): string {
  switch (direction) {
    case 'positive':
      return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
    case 'negative':
      return 'bg-destructive/10 text-destructive border-destructive/20';
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
}

export function formatAdjustmentDiff(
  qtyDiff: number | string | null | undefined,
  locale: 'id' | 'en',
): string {
  const val = parseDecimal(qtyDiff);
  const formatted = Math.abs(val).toLocaleString(
    locale === 'id' ? 'id-ID' : 'en-US',
  );
  if (val > 0) return `+${formatted}`;
  if (val < 0) return `-${formatted}`;
  return '0';
}

export function isSameLocalDate(dateStr: string, targetDate = new Date()): boolean {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === targetDate.getFullYear() &&
    d.getMonth() === targetDate.getMonth() &&
    d.getDate() === targetDate.getDate()
  );
}
