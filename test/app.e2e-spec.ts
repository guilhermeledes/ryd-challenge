import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from './../src/app.module';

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

    const orderResponse = await request(app.getHttpServer())
      .post('/v4/orders')
      .send({
        poiId: 'de-berlin-001',
        productType: 'fuel',
        quantity: 2,
      })
      .expect(201);

    const createdOrder = orderResponse.body;
    expect(createdOrder).toEqual(
      expect.objectContaining({
        poiId: 'de-berlin-001',
        totalAmountMinor: 350,
        currency: 'EUR',
        status: 'CREATED',
      }),
    );
    expect(createdOrder.createdAt).toEqual(expect.any(String));
    expect(new Date(createdOrder.createdAt).toISOString()).toBe(
      createdOrder.createdAt,
    );

    const authorizedOrder = await request(app.getHttpServer())
      .post(`/v4/orders/${createdOrder.id}/authorize`)
      .send({ idempotencyKey: 'authorize-happy-path' })
      .expect(201);
    expect(authorizedOrder.body.status).toBe('PAYMENT_AUTHORIZED');

    const acquiredOrder = await request(app.getHttpServer())
      .put(`/v4/orders/${createdOrder.id}/acquire`)
      .send({ idempotencyKey: 'acquire-happy-path' })
      .expect(200);
    expect(acquiredOrder.body.status).toBe('PRODUCT_PENDING');

    const acquiredAfterPolling = await request(app.getHttpServer())
      .get(`/v4/orders/${createdOrder.id}`)
      .expect(200);
    expect(acquiredAfterPolling.body.status).toBe('PRODUCT_ACQUIRED');

    const completedOrder = await request(app.getHttpServer())
      .get(`/v4/orders/${createdOrder.id}`)
      .expect(200);
    expect(completedOrder.body.status).toBe('COMPLETED');
    expect(completedOrder.body.invoice).toEqual({
      id: `invoice-${createdOrder.id}`,
      amountMinor: 350,
      currency: 'EUR',
      issuedAt: completedOrder.body.updatedAt,
    });
    expect(new Date(completedOrder.body.updatedAt).toISOString()).toBe(
      completedOrder.body.updatedAt,
    );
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
      .send({})
      .expect(201);

    await request(app.getHttpServer())
      .post(`/v4/orders/${orderId}/authorize`)
      .send({})
      .expect(400);
  });
});
