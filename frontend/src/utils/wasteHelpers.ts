import type { Waste } from '@/types/waste';
import { parseDecimal } from '@/utils/stokMovementHelpers';

export function getWasteEstimatedLoss(waste: Waste): number {
  const qty = parseDecimal(waste.qty);
  const avgCost = parseDecimal(waste.Ingredient?.average_cost);
  return qty * avgCost;
}
