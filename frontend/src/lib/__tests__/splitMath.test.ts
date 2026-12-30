import { describe, expect, it } from 'vitest';
import {
  calculateEqualSplits,
  calculatePercentageSplits,
  validateExactSplits,
} from '@/lib/splitMath';

describe('splitMath', () => {
  it('distributes uneven equal splits deterministically without losing minor units', () => {
    // 1000.00 PKR (100000 minor) split 3 ways -> 33334, 33333, 33333
    const shares = calculateEqualSplits(100_000, ['a', 'b', 'c']);
    expect(shares).toEqual({ a: 33_334, b: 33_333, c: 33_333 });
    expect(shares.a + shares.b + shares.c).toBe(100_000);
  });

  it('handles empty participants or zero totals gracefully', () => {
    expect(calculateEqualSplits(0, ['a', 'b'])).toEqual({ a: 0, b: 0 });
    expect(calculateEqualSplits(10_000, [])).toEqual({});
  });

  it('validates exact splits and reports remaining discrepancy', () => {
    const valid = validateExactSplits(250_000, { a: 100_000, b: 70_000, c: 40_000, d: 40_000 });
    expect(valid).toEqual({ valid: true, allocatedMinor: 250_000, remainingMinor: 0 });

    const invalid = validateExactSplits(250_000, { a: 100_000, b: 100_000 });
    expect(invalid.valid).toBe(false);
    expect(invalid.remainingMinor).toBe(50_000);

    const negative = validateExactSplits(10_000, { a: 15_000, b: -5_000 });
    expect(negative.valid).toBe(false);
  });

  it('computes percentage splits with largest-remainder reconciliation', () => {
    // 1000.00 PKR split 33.33 / 33.33 / 33.34 -> sums exactly to 100000 minor
    const res = calculatePercentageSplits(100_000, { a: 33.33, b: 33.33, c: 33.34 });
    expect(res.valid).toBe(true);
    const total = Object.values(res.sharesMinor).reduce((s, v) => s + v, 0);
    expect(total).toBe(100_000);

    const bad = calculatePercentageSplits(100_000, { a: 50, b: 30 });
    expect(bad.valid).toBe(false);
    expect(bad.remainingPercent).toBe(20);
  });
});
