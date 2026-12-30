import { describe, expect, it } from 'vitest';
import { formatCurrency, toMinorUnits } from '@/lib/currency';

describe('currency', () => {
  it('converts major units cleanly into integer minor units', () => {
    expect(toMinorUnits('1200')).toBe(120_000);
    expect(toMinorUnits('19.99')).toBe(1_999);
    expect(toMinorUnits('invalid')).toBe(0);
  });

  it('formats PKR and USD amounts with optional sign', () => {
    expect(formatCurrency(400_000, 'PKR')).toBe('Rs. 4,000');
    expect(formatCurrency(120_000, 'PKR', { signed: true })).toBe('+ Rs. 1,200');
    expect(formatCurrency(-80_000, 'PKR', { signed: true })).toBe('- Rs. 800');
    expect(formatCurrency(25_50, 'USD')).toBe('$25.50');
  });
});
