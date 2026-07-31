# Fueling Order Engine

NestJS in-memory implementation of the Coding Challenge's Section 1 fueling flow.

## Setup

The repository uses npm, with `package-lock.json` as its single lockfile.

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

- `GET /v4/pois` and `GET /v4/pois/:id` retrieve POIs and products.
- `POST /v4/orders` creates an order from a POI, product, quantity, optional voucher percentage, and optional odometer reading.
- `POST /v4/orders/:id/authorize` authorizes payment.
- `PUT /v4/orders/:id/acquire` starts acquisition and returns `PRODUCT_PENDING`.
- `GET /v4/orders/:id` polls through `PRODUCT_ACQUIRED` and then lazily settles as `COMPLETED` with an invoice.
- `PATCH /events/fastlane-topup/:orderId` updates the odometer after settlement.

## Implementation choices

- Persistence is in memory; no database is required.
- Settlement occurs on the second order poll after acquisition. The invoice amount is the post-discount amount.

### Track A: authorization safety

Authorization accepts `vehicleId`, `amountMinor`, and `idempotencyKey`.
The same key and request returns the original authorization snapshot; reusing
the key with a different vehicle or amount returns a conflict. Each successful
authorization reserves against an 8,000 minor-unit daily cap keyed by vehicle,
POI-local `businessDate`, and currency.

The in-memory reservation check and write are one synchronous operation in the
Node.js process, so `Promise.all` requests cannot interleave between the check
and reservation. A production version should move the reservation and
idempotency record into a durable transactional store with a conditional
update or row lock.

### Date and time

- Every persisted and returned timestamp uses `Date.toISOString()`, so it is
  UTC with the ISO `Z` suffix. This includes order creation/update times,
  invoice issuance, and odometer updates.
- Each POI stores an IANA timezone: `Europe/Berlin` for Germany,
  `Europe/Warsaw` for Poland, and `Europe/Bucharest` for Romania.
- The order's `businessDate` is a date-only value derived from the UTC
  creation instant with `Intl.DateTimeFormat` and that POI timezone. The
  conversion uses the timezone database rather than a fixed offset, so winter
  and summer DST offsets are handled correctly for all three zones. The test
  covers Warsaw's spring DST boundary; the same conversion serves the Berlin
  and Bucharest fixtures.

### Money and discounts

- All stored, compared, and calculated money values use integer minor units.
  `quantity` may be fractional because it represents a physical quantity, but
  prices, totals, discounts, amounts due, and invoice amounts are integers.
- `decimal.js` performs quantity multiplication and voucher calculations so
  binary floating-point arithmetic never determines a money result.
- A request may provide `voucherPercent` from 0 to 100. The implementation
  calculates `discountAmountMinor` as `amountMinor * percent / 100`, then
  calculates `amountDueMinor` by subtraction.
- Both quantity totals and percentage discounts round to the nearest minor
  unit using decimal.js `ROUND_HALF_UP`: an exact `.5` rounds away from zero.
  For example, `175 * 0.1` becomes `18` minor units, and 10% of `315` becomes
  `32` minor units.

## Scope

Section 1 and P1 Track A are implemented with success, rejection, timestamp,
precision, invoice, Warsaw DST, idempotency, and concurrency-cap tests. P1
Tracks B and C and the optional P2 conceptual sections are intentionally
deferred.
