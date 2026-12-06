import type { StokTransfer } from '@/types/stokTransfer';
import { parseDecimal } from '@/utils/stokMovementHelpers';

export function getTransferStatusBadgeClass(status: string): string {
  switch (status) {
    case 'draft':
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20';
    case 'approved':
      return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20';
    case 'completed':
      return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
    case 'cancelled':
      return 'bg-destructive/10 text-destructive border-destructive/20';
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
}

export function getTransferStatusLabel(
  status: string,
  locale: 'id' | 'en',
): string {
  const labelsId: Record<string, string> = {
    draft: 'Draft (Reserved)',
    approved: 'Disetujui',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
  };
  const labelsEn: Record<string, string> = {
    draft: 'Draft (Reserved)',
    approved: 'Approved',
    completed: 'Completed',
    cancelled: 'Cancelled',
  };
  return (locale === 'id' ? labelsId : labelsEn)[status] || status;
}

export function getTotalTransferQty(transfer: StokTransfer): number {
  const items = transfer.StokTransferItem ?? [];
  return items.reduce((sum, it) => sum + parseDecimal(it.qty), 0);
}

export function isValidYearDate(dateStr: string | null | undefined): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  return !Number.isNaN(d.getTime()) && d.getFullYear() > 1900;
}
