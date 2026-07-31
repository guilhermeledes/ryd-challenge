import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from './../src/app.module';

function expectUtcTimestamp(value: string) {
  expect(value).toEqual(expect.any(String));
  expect(new Date(value).toISOString()).toBe(value);
}

describe('Fueling order flow (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('completes the in-memory fueling flow', async () => {
    const poisResponse = await request(app.getHttpServer())
      .get('/v4/pois')
      .expect(200);

    expect(poisResponse.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'de-berlin-001' }),
      ]),
    );

    await request(app.getHttpServer())
      .get('/v4/pois/de-berlin-001')
      .expect(200)
      .expect(({ body }) => {
        expect(body).toEqual(
          expect.objectContaining({
            flowType: 'AUTOMATIC',
            paymentMethods: expect.arrayContaining(['WALLET']),
            pumps: expect.arrayContaining([
              expect.objectContaining({
                id: 'pump-1',
                productTypes: expect.arrayContaining(['fuel']),
              }),
            ]),
            timezone: 'Europe/Berlin',
            products: expect.arrayContaining([
              expect.objectContaining({ type: 'fuel' }),
            ]),
          }),
        );
      });

    const orderResponse = await request(app.getHttpServer())
      .post('/v4/orders')
      .send({
        poiId: 'de-berlin-001',
        productType: 'fuel',
        quantity: 2,
        voucherPercent: 10,
        odometer: 12345.6,
      })
      .expect(201);

    const createdOrder = orderResponse.body;
    expect(createdOrder).toEqual(
      expect.objectContaining({
        poiId: 'de-berlin-001',
        totalAmountMinor: 350,
        discountPercent: 10,
        discountAmountMinor: 35,
        amountDueMinor: 315,
        currency: 'EUR',
        status: 'CREATED',
      }),
    );
    expectUtcTimestamp(createdOrder.createdAt);
    expectUtcTimestamp(createdOrder.updatedAt);
    expect(createdOrder.businessDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    const authorizedOrder = await request(app.getHttpServer())
      .post(`/v4/orders/${createdOrder.id}/authorize`)
      .send({
        amountMinor: 315,
        idempotencyKey: 'authorize-happy-path',
        vehicleId: 'vehicle-happy-path',
      })
      .expect(201);
    expect(authorizedOrder.body.status).toBe('PAYMENT_AUTHORIZED');
    expectUtcTimestamp(authorizedOrder.body.createdAt);
    expectUtcTimestamp(authorizedOrder.body.updatedAt);

    const acquiredOrder = await request(app.getHttpServer())
      .put(`/v4/orders/${createdOrder.id}/acquire`)
      .send({ idempotencyKey: 'acquire-happy-path' })
      .expect(200);
    expect(acquiredOrder.body.status).toBe('PRODUCT_PENDING');
    expectUtcTimestamp(acquiredOrder.body.createdAt);
    expectUtcTimestamp(acquiredOrder.body.updatedAt);

    const acquiredAfterPolling = await request(app.getHttpServer())
      .get(`/v4/orders/${createdOrder.id}`)
      .expect(200);
    expect(acquiredAfterPolling.body.status).toBe('PRODUCT_ACQUIRED');
    expectUtcTimestamp(acquiredAfterPolling.body.createdAt);
    expectUtcTimestamp(acquiredAfterPolling.body.updatedAt);

    const completedOrder = await request(app.getHttpServer())
      .get(`/v4/orders/${createdOrder.id}`)
      .expect(200);
    expect(completedOrder.body.status).toBe('COMPLETED');
    expect(completedOrder.body.invoice).toEqual({
      id: `invoice-${createdOrder.id}`,
      amountMinor: 315,
      currency: 'EUR',
      issuedAt: completedOrder.body.updatedAt,
    });
    expectUtcTimestamp(completedOrder.body.createdAt);
    expectUtcTimestamp(completedOrder.body.updatedAt);
    expectUtcTimestamp(completedOrder.body.invoice.issuedAt);

    const odometerResponse = await request(app.getHttpServer())
      .patch(`/events/fastlane-topup/${createdOrder.id}`)
      .send({ odometer: 12350.1 })
      .expect(200);
    expect(odometerResponse.body.odometer).toBe(12350.1);
    expectUtcTimestamp(odometerResponse.body.odometerUpdatedAt);
  });

  it('rejects authorizing an already-authorized order', async () => {
    const orderResponse = await request(app.getHttpServer())
      .post('/v4/orders')
      .send({
        poiId: 'pl-warsaw-001',
        productType: 'fuel',
        quantity: 1,
      })
      .expect(201);

    const orderId = orderResponse.body.id;

    await request(app.getHttpServer())
      .post(`/v4/orders/${orderId}/authorize`)
      .send({
        amountMinor: 720,
        idempotencyKey: 'authorize-rejection-second',
        vehicleId: 'vehicle-rejection',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/v4/orders/${orderId}/authorize`)
      .send({
        amountMinor: 720,
        idempotencyKey: 'authorize-rejection',
        vehicleId: 'vehicle-rejection',
      })
      .expect(400);
  });

  it('requires strict authorization inputs and protects replay and cap behavior', async () => {
    await app.listen(0, '127.0.0.1');
    const address = app.getHttpServer().address();
    if (!address || typeof address === 'string') {
      throw new Error('Expected the E2E server to listen on a TCP port');
    }

    const api = () => request(`http://127.0.0.1:${address.port}`);
    const createOrder = async () => {
      const response = await api()
        .post('/v4/orders')
        .send({
          poiId: 'pl-warsaw-001',
          productType: 'fuel',
          quantity: 1,
        })
        .expect(201);

      return response.body.id as string;
    };

    const strictOrderId = await createOrder();
    for (const invalidAuthorization of [
      { amountMinor: 1, vehicleId: 'vehicle-strict-inputs' },
      { idempotencyKey: 'strict-inputs', vehicleId: 'vehicle-strict-inputs' },
      { amountMinor: 1, idempotencyKey: 'strict-inputs' },
    ]) {
      await api()
        .post(`/v4/orders/${strictOrderId}/authorize`)
        .send(invalidAuthorization)
        .expect(400);
    }

    const replayOrderId = await createOrder();
    const authorization = {
      amountMinor: 3_500,
      idempotencyKey: 'authorize-e2e-replay',
      vehicleId: 'vehicle-e2e-replay',
    };
    const first = await api()
      .post(`/v4/orders/${replayOrderId}/authorize`)
      .send(authorization)
      .expect(201);
    const replay = await api()
      .post(`/v4/orders/${replayOrderId}/authorize`)
      .send(authorization)
      .expect(201);

    expect(replay.body).toEqual(first.body);

    await api()
      .post(`/v4/orders/${replayOrderId}/authorize`)
      .send({ ...authorization, amountMinor: 3_501 })
      .expect(409);

    const capOrderIds = await Promise.all([
      createOrder(),
      createOrder(),
      createOrder(),
    ]);
    const capResults = await Promise.all(
      capOrderIds.map((orderId, index) =>
        api()
          .post(`/v4/orders/${orderId}/authorize`)
          .send({
            amountMinor: 3_000,
            idempotencyKey: `authorize-e2e-cap-${index}`,
            vehicleId: 'vehicle-e2e-cap',
          }),
      ),
    );

    expect(capResults.filter(({ status }) => status === 201)).toHaveLength(2);
    expect(capResults.filter(({ status }) => status === 409)).toHaveLength(1);
    expect(
      capResults
        .filter(({ status }) => status === 201)
        .reduce((total, { body }) => total + body.authorizedAmountMinor, 0),
    ).toBe(6_000);
  });
});
