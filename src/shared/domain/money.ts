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

export function multiplyMinor(unitPriceMinor: number, quantity: number): number {
  return Math.round(unitPriceMinor * quantity);
}
