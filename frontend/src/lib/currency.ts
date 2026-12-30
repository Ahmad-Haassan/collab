import type { CurrencyCode } from '@/types/domain';

const CURRENCY_PREFIX: Record<CurrencyCode, string> = {
  PKR: 'Rs.',
  USD: '$',
  EUR: '€',
  GBP: '£',
};

export const CURRENCY_OPTIONS: Array<{ value: CurrencyCode; label: string; symbol: string }> = [
  { value: 'PKR', label: 'PKR (Rs.)', symbol: 'Rs.' },
  { value: 'USD', label: 'USD ($)', symbol: '$' },
  { value: 'EUR', label: 'EUR (€)', symbol: '€' },
  { value: 'GBP', label: 'GBP (£)', symbol: '£' },
];

export function getCurrencySymbol(currency: CurrencyCode): string {
  return CURRENCY_PREFIX[currency] ?? 'Rs.';
}

/**
 * Converts a major currency amount (e.g. 1250.50) into integer minor units (125050).
 */
export function toMinorUnits(majorAmount: number | string): number {
  const numeric = typeof majorAmount === 'string' ? Number(majorAmount.trim()) : majorAmount;
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  return Math.round(numeric * 100);
}

export function fromMinorUnits(minorAmount: number): number {
  return minorAmount / 100;
}

export function formatCurrency(
  minorAmount: number,
  currency: CurrencyCode = 'PKR',
  options?: { signed?: boolean; showZeroDecimals?: boolean },
): string {
  const signed = options?.signed ?? false;
  const isNegative = minorAmount < 0;
  const isPositive = minorAmount > 0;
  const absMajor = Math.abs(minorAmount) / 100;
  const hasFractional = Math.abs(minorAmount) % 100 !== 0;
  const showDecimals = options?.showZeroDecimals ?? hasFractional;

  const formattedNumber = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(absMajor);

  const prefix = getCurrencySymbol(currency);
  const symbolPart = currency === 'PKR' ? `${prefix} ${formattedNumber}` : `${prefix}${formattedNumber}`;

  if (signed) {
    if (isPositive) return `+ ${symbolPart}`;
    if (isNegative) return `- ${symbolPart}`;
    return symbolPart;
  }

  return isNegative ? `- ${symbolPart}` : symbolPart;
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatShortDate(isoDate: string): string {
  const parsed = new Date(`${isoDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(parsed);
}
