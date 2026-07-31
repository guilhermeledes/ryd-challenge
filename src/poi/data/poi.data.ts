export const POIS = [
  {
    id: 'de-berlin-001',
    country: 'DE',
    timezone: 'Europe/Berlin',
    currency: 'EUR',
    flowType: 'AUTOMATIC',
    paymentMethods: ['WALLET'],
    pumps: [{ id: 'pump-1', productTypes: ['fuel', 'ev'] }],
    products: [
      { type: 'fuel', priceMinor: 175 },
      { type: 'ev', priceMinor: 49 },
    ],
  },
  {
    id: 'pl-warsaw-001',
    country: 'PL',
    timezone: 'Europe/Warsaw',
    currency: 'PLN',
    flowType: 'AUTOMATIC',
    paymentMethods: ['WALLET'],
    pumps: [{ id: 'pump-1', productTypes: ['fuel', 'ev'] }],
    products: [
      { type: 'fuel', priceMinor: 720 },
      { type: 'ev', priceMinor: 210 },
    ],
  },
  {
    id: 'ro-bucharest-001',
    country: 'RO',
    timezone: 'Europe/Bucharest',
    currency: 'RON',
    flowType: 'AUTOMATIC',
    paymentMethods: ['WALLET'],
    pumps: [{ id: 'pump-1', productTypes: ['fuel', 'ev'] }],
    products: [
      { type: 'fuel', priceMinor: 810 },
      { type: 'ev', priceMinor: 250 },
    ],
  },
];
