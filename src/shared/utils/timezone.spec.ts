import { localCalendarDate } from './timezone';

function offsetAt(instant: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    timeZone,
    timeZoneName: 'longOffset',
  })
    .formatToParts(new Date(instant))
    .find(({ type }) => type === 'timeZoneName')!.value;
}

describe('localCalendarDate', () => {
  it('follows the Warsaw DST offset transition and local calendar day', () => {
    expect(offsetAt('2026-03-29T00:59:00.000Z', 'Europe/Warsaw')).toBe(
      'GMT+01:00',
    );
    expect(offsetAt('2026-03-29T01:00:00.000Z', 'Europe/Warsaw')).toBe(
      'GMT+02:00',
    );
    expect(localCalendarDate('2026-03-29T00:30:00.000Z', 'Europe/Warsaw')).toBe(
      '2026-03-29',
    );
    expect(localCalendarDate('2026-03-29T22:30:00.000Z', 'Europe/Warsaw')).toBe(
      '2026-03-30',
    );
  });

  it('uses the Bucharest local calendar day after its DST transition', () => {
    expect(
      localCalendarDate('2026-03-29T21:30:00.000Z', 'Europe/Bucharest'),
    ).toBe('2026-03-30');
  });
});
