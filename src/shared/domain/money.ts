import Decimal from 'decimal.js';

export type Currency = 'EUR' | 'PLN' | 'RON';

export interface Money {
  amountMinor: number;
  currency: Currency;
}

export function assertSameCurrency(a: Money, b: Money) {
  if (a.currency !== b.currency) {
    throw new Error('Currency mismatch');
  }
}

function roundToMinorUnits(value: Decimal): number {
  const rounded = value.toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  const amountMinor = rounded.toNumber();

  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError('Money amount exceeds safe integer range');
  }

  return amountMinor;
}

export function multiplyMinor(
  unitPriceMinor: number,
  quantity: number,
): number {
  if (!Number.isSafeInteger(unitPriceMinor) || unitPriceMinor < 0) {
    throw new RangeError('Unit price must be a non-negative integer');
  }

  return roundToMinorUnits(new Decimal(unitPriceMinor).mul(quantity));
}

export function percentageDiscountMinor(
  amountMinor: number,
  percentage: number,
): number {
  if (!Number.isSafeInteger(amountMinor) || amountMinor < 0) {
    throw new RangeError('Amount must be a non-negative integer');
  }

  if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
    throw new RangeError('Percentage must be between 0 and 100');
  }

  return roundToMinorUnits(
    new Decimal(amountMinor).mul(percentage).dividedBy(100),
  );
}
