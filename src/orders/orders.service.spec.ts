import { Test, TestingModule } from '@nestjs/testing';
import { PoiService } from '../poi/poi.service';
import { OrdersService } from './orders.service';
import { OrdersStore } from './store/orders.store';

describe('OrdersService', () => {
  let service: OrdersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [OrdersService, PoiService, OrdersStore],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
