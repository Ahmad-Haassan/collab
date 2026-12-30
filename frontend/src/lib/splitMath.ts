export interface ExactValidationResult {
  valid: boolean;
  allocatedMinor: number;
  remainingMinor: number;
}

export interface PercentageSplitResult {
  valid: boolean;
  totalPercent: number;
  remainingPercent: number;
  sharesMinor: Record<string, number>;
}

/**
 * Splits totalMinor evenly across participantIds.
 * Any remainder (totalMinor % n) is distributed +1 minor unit to the first r participants
 * so the returned shares always sum exactly to totalMinor.
 */
export function calculateEqualSplits(
  totalMinor: number,
  participantIds: string[],
): Record<string, number> {
  const result: Record<string, number> = {};
  if (totalMinor <= 0 || participantIds.length === 0) {
    for (const id of participantIds) {
      result[id] = 0;
    }
    return result;
  }

  const count = participantIds.length;
  const baseShare = Math.floor(totalMinor / count);
  const remainder = totalMinor % count;

  participantIds.forEach((id, index) => {
    result[id] = baseShare + (index < remainder ? 1 : 0);
  });

  return result;
}

/**
 * Validates that user-entered exact minor-unit amounts sum exactly to totalMinor.
 */
export function validateExactSplits(
  totalMinor: number,
  splits: Record<string, number>,
): ExactValidationResult {
  const values = Object.values(splits);
  const hasNegative = values.some((v) => !Number.isFinite(v) || v < 0);
  const allocatedMinor = values.reduce((sum, val) => sum + (Number.isFinite(val) ? Math.round(val) : 0), 0);
  const remainingMinor = totalMinor - allocatedMinor;

  return {
    valid: !hasNegative && totalMinor > 0 && remainingMinor === 0,
    allocatedMinor,
    remainingMinor,
  };
}

/**
 * Converts per-participant percentages into integer minor-unit shares using
 * largest-remainder rounding so shares sum exactly to totalMinor.
 */
export function calculatePercentageSplits(
  totalMinor: number,
  percentages: Record<string, number>,
): PercentageSplitResult {
  const entries = Object.entries(percentages);
  const hasInvalid = entries.some(([, pct]) => !Number.isFinite(pct) || pct < 0);
  const rawTotalPercent = entries.reduce((sum, [, pct]) => sum + (Number.isFinite(pct) ? pct : 0), 0);
  const totalPercent = Math.round(rawTotalPercent * 100) / 100;
  const remainingPercent = Math.round((100 - totalPercent) * 100) / 100;
  const valid = !hasInvalid && totalMinor > 0 && Math.abs(remainingPercent) <= 0.01;

  const sharesMinor: Record<string, number> = {};
  if (entries.length === 0 || totalMinor <= 0) {
    for (const [id] of entries) {
      sharesMinor[id] = 0;
    }
    return { valid: false, totalPercent, remainingPercent, sharesMinor };
  }

  const exactFloors = entries.map(([id, pct]) => {
    const exact = (totalMinor * pct) / 100;
    const floored = Math.floor(exact);
    return { id, floored, remainder: exact - floored };
  });

  let distributed = 0;
  for (const item of exactFloors) {
    sharesMinor[item.id] = item.floored;
    distributed += item.floored;
  }

  if (valid) {
    let leftover = totalMinor - distributed;
    const sorted = [...exactFloors].sort((a, b) => b.remainder - a.remainder);
    let idx = 0;
    while (leftover > 0 && sorted.length > 0) {
      sharesMinor[sorted[idx % sorted.length].id] += 1;
      leftover -= 1;
      idx += 1;
    }
  }

  return {
    valid,
    totalPercent,
    remainingPercent,
    sharesMinor,
  };
}
