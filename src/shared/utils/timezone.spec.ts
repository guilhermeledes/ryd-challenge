import { localCalendarDate } from './timezone';

describe('localCalendarDate', () => {
  it('uses the POI local calendar day across Warsaw DST', () => {
    expect(localCalendarDate('2026-03-29T00:30:00.000Z', 'Europe/Warsaw')).toBe(
      '2026-03-29',
    );
    expect(localCalendarDate('2026-03-29T22:30:00.000Z', 'Europe/Warsaw')).toBe(
      '2026-03-30',
    );
  });
});
