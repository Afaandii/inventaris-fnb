import type { StokOpnameItem } from '@/types/stokOpname';
import { parseDecimal } from '@/utils/stokMovementHelpers';

export function getOpnameStatusBadgeClass(status: string): string {
  switch (status) {
    case 'draft':
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20';
    case 'approved':
      return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20';
    case 'completed':
      return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
}

export function getOpnameStatusLabel(
  status: string,
  locale: 'id' | 'en',
): string {
  const labelsId: Record<string, string> = {
    draft: 'Draft',
    approved: 'Disetujui',
    completed: 'Selesai',
  };
  const labelsEn: Record<string, string> = {
    draft: 'Draft',
    approved: 'Approved',
    completed: 'Completed',
  };
  return (locale === 'id' ? labelsId : labelsEn)[status] || status;
}

export function summarizeOpnameVariance(items: StokOpnameItem[]) {
  let surplusCount = 0;
  let deficitCount = 0;
  let matchedCount = 0;

  items.forEach((it) => {
    const diff = parseDecimal(it.difference_qty);
    if (diff > 0) surplusCount++;
    else if (diff < 0) deficitCount++;
    else matchedCount++;
  });

  return { surplusCount, deficitCount, matchedCount };
}
