import { Test, TestingModule } from '@nestjs/testing';
import { PoiService } from '../poi/poi.service';
import { OrdersService } from './orders.service';
import { DAILY_FLEET_SPEND_CAP_MINOR, OrdersStore } from './store/orders.store';

describe('OrdersService', () => {
  let service: OrdersService;
  let store: OrdersStore;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [OrdersService, PoiService, OrdersStore],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
    store = module.get<OrdersStore>(OrdersStore);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('replays an authorization and rejects a reused key with a different request', () => {
    const order = service.create({
      poiId: 'de-berlin-001',
      productType: 'fuel',
      quantity: 2,
    });
    const request = {
      amountMinor: 3_500,
      idempotencyKey: 'idempotent-authorization',
      vehicleId: 'vehicle-idempotent',
    };

    const first = service.preAuthorize(order.id, request);
    const replay = service.preAuthorize(order.id, request);

    expect(replay).toEqual(first);
    expect(replay.status).toBe('PAYMENT_AUTHORIZED');
    expect(() =>
      service.preAuthorize(order.id, {
        ...request,
        amountMinor: 3_501,
      }),
    ).toThrow('Idempotency key was reused with a different request');

    const secondOrder = service.create({
      poiId: 'de-berlin-001',
      productType: 'fuel',
      quantity: 1,
    });
    const afterReplay = service.preAuthorize(secondOrder.id, {
      amountMinor: DAILY_FLEET_SPEND_CAP_MINOR - 3_500,
      idempotencyKey: 'after-replay',
      vehicleId: 'vehicle-idempotent',
    });

    expect(afterReplay.authorizedAmountMinor).toBe(4_500);
    expect(
      store.getAuthorizedSpend(
        'vehicle-idempotent',
        first.authorizedBusinessDate!,
        'EUR',
      ),
    ).toBe(DAILY_FLEET_SPEND_CAP_MINOR);
  });

  it('does not exceed the daily cap under concurrent authorizations', async () => {
    const orders = Array.from({ length: 3 }, () =>
      service.create({
        poiId: 'pl-warsaw-001',
        productType: 'fuel',
        quantity: 1,
      }),
    );

    const results = await Promise.all(
      orders.map(async (order, index) => {
        try {
          return {
            ok: true as const,
            order: service.preAuthorize(order.id, {
              amountMinor: 3_000,
              idempotencyKey: `concurrent-${index}`,
              vehicleId: 'vehicle-concurrent',
            }),
          };
        } catch (error) {
          return { error, ok: false as const };
        }
      }),
    );

    expect(results.filter((result) => result.ok)).toHaveLength(2);
    expect(results.filter((result) => !result.ok)).toHaveLength(1);
    const successfulOrder = results.find((result) => result.ok)?.order;

    expect(successfulOrder).toBeDefined();
    expect(
      store.getAuthorizedSpend(
        'vehicle-concurrent',
        successfulOrder!.authorizedBusinessDate!,
        'PLN',
      ),
    ).toBe(6_000);
  });
});
