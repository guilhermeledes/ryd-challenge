# Fueling Order Engine

NestJS service for fueling orders, payment authorization, pump acquisition,
settlement, and odometer updates. State is stored in memory.

## Setup

The repository uses npm and `package-lock.json` as its single lockfile.

```bash
npm ci
npm run start
```

Useful commands:

```bash
npm test
npm run test:e2e
npm run build
```

## API

- `GET /v4/pois` and `GET /v4/pois/:id` retrieve POIs, products,
  `flowType: "AUTOMATIC"`, supported `paymentMethods`, and static pump
  metadata.
- `POST /v4/orders` creates an order from a POI, product, quantity, optional
  voucher percentage, and optional odometer reading.
- `POST /v4/orders/:id/authorize` authorizes payment. `amountMinor`,
  `vehicleId`, and `idempotencyKey` are required.
- `PUT /v4/orders/:id/acquire` starts acquisition and returns
  `PRODUCT_PENDING`.
- `GET /v4/orders/:id` polls through `PRODUCT_ACQUIRED` and then lazily settles
  as `COMPLETED` with an invoice.
- `PATCH /events/fastlane-topup/:orderId` updates the odometer after settlement.

## Architecture and behavior

- Persistence is process-local and in memory; no database is required.
- POI payment methods, flow type, and pump metadata are static fixtures. The
  service does not integrate with real pumps or payment providers.
- Settlement occurs on the second order poll after acquisition. The invoice
  amount is the post-discount amount.

### Authorization safety

Authorization requires `vehicleId`, `amountMinor`, and `idempotencyKey` at the
HTTP boundary. Repeating the same request with the same key returns the
original authorization snapshot. Reusing a key with a different vehicle or
amount returns a conflict.

Successful authorizations reserve against an 8,000 minor-unit daily cap keyed
by vehicle, POI-local `businessDate`, and currency. The in-memory reservation
check and write are one synchronous operation in the Node.js process, so
concurrent HTTP requests cannot interleave between the check and reservation.

A naive `read total -> check -> write` implementation with an asynchronous
store round trip is unsafe: concurrent requests can read the same old total,
all pass the check, and collectively exceed the cap. The E2E test fires three
authorize requests with `Promise.all`, expecting two successes, one rejection,
and a 6,000-minor-unit reserved total. A production deployment should move
reservation and idempotency records into a durable transactional store with a
conditional update or row lock.

### Date and time

- Every persisted and returned timestamp uses `Date.toISOString()`, so it is
  UTC with the ISO `Z` suffix. This includes order creation/update times,
  invoice issuance, and odometer updates.
- Each POI stores an IANA timezone: `Europe/Berlin`, `Europe/Warsaw`, or
  `Europe/Bucharest`.
- An order's `businessDate` is derived from its UTC creation instant with
  `Intl.DateTimeFormat` and the POI timezone. The timezone database handles
  winter and summer offsets. Tests cover the Warsaw spring transition from
  GMT+01:00 to GMT+02:00 and a Bucharest local-day conversion.

### Money and discounts

- All stored, compared, and calculated money values use integer minor units.
  `quantity` may be fractional because it represents a physical quantity, but
  prices, totals, discounts, amounts due, and invoice amounts are integers.
- `decimal.js` performs quantity multiplication and voucher calculations so
  binary floating-point arithmetic never determines a money result.
- `voucherPercent` accepts values from 0 to 100. The implementation calculates
  `discountAmountMinor` as `amountMinor * percent / 100`, then subtracts it from
  the original amount.
- Quantity totals and percentage discounts use decimal.js `ROUND_HALF_UP` to
  round to the nearest minor unit; an exact `.5` rounds away from zero. For
  example, `175 * 0.1` becomes `18` minor units, and 10% of `315` becomes `32`.
