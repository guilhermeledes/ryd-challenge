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
- Persisted and returned timestamps are UTC ISO strings. `businessDate` is calculated from the POI's IANA timezone, including DST behavior.
- Money is stored as integer minor units. Decimal arithmetic is used for quantity multiplication and percentage vouchers; discounts round half up to the nearest minor unit.
- Settlement occurs on the second order poll after acquisition. The invoice amount is the post-discount amount.

## Scope

Section 1 is implemented with success, rejection, timestamp, precision, invoice, and Warsaw DST tests. P1 concurrency/idempotency conflict handling, fleet limits, lifecycle reconstruction, and settlement bug-hunt tracks are intentionally deferred.
