import { multiplyMinor, percentageDiscountMinor } from './money';

describe('money helpers', () => {
  it('uses decimal-safe half-up rounding for quantity multiplication', () => {
    expect(multiplyMinor(175, 0.1)).toBe(18);
  });

  it('rounds percentage discounts to the nearest minor unit half up', () => {
    expect(percentageDiscountMinor(350, 10)).toBe(35);
    expect(percentageDiscountMinor(315, 10)).toBe(32);
  });
});
