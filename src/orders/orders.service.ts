import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { PoiService } from '../poi/poi.service';
import { saveIdempotent, getIdempotent } from '../shared/domain/idempotency';
import { Currency, multiplyMinor } from '../shared/domain/money';
import { OrderStatus } from '../shared/domain/order-status';
import { nowIso } from '../shared/utils/timezone';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersStore } from './store/orders.store';
import { Order } from './models/order.model';

@Injectable()
export class OrdersService {
  constructor(
    private readonly poiService: PoiService,
    private readonly ordersStore: OrdersStore,
  ) {}

  create(dto: CreateOrderDto): Order {
    const poi = this.poiService.findById(dto.poiId);
    const product = poi.products.find((p) => p.type === dto.productType);

    if (!product) {
      throw new BadRequestException('Product not available at POI');
    }

    const totalAmountMinor = multiplyMinor(product.priceMinor, dto.quantity);

    const order: Order = {
      id: randomUUID(),
      poiId: dto.poiId,
      productType: dto.productType,
      quantity: dto.quantity,
      unitPriceMinor: product.priceMinor,
      totalAmountMinor,
      currency: poi.currency as Currency,
      status: OrderStatus.CREATED,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };

    return this.ordersStore.save(order);
  }

  findAll() {
    return this.ordersStore.getAll();
  }

  findById(id: string) {
    const order = this.ordersStore.getById(id);
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  poll(orderId: string) {
    const order = this.findById(orderId);

    if (order.status === OrderStatus.PRODUCT_PENDING) {
      this.updateStatus(order, OrderStatus.PRODUCT_ACQUIRED);
    } else if (order.status === OrderStatus.PRODUCT_ACQUIRED) {
      this.settleOrder(order);
    }

    return order;
  }

  preAuthorize(orderId: string, idempotencyKey?: string) {
    if (idempotencyKey) {
      const cached = getIdempotent<Order>(`preauth:${orderId}:${idempotencyKey}`);
      if (cached) return cached;
    }

    const order = this.findById(orderId);

    if (
      order.status !== OrderStatus.CREATED
    ) {
      throw new BadRequestException('Invalid state for pre-authorization');
    }

    this.updateStatus(order, OrderStatus.PAYMENT_AUTHORIZATION_STARTED);
    this.updateStatus(order, OrderStatus.PAYMENT_PENDING);
    this.updateStatus(order, OrderStatus.PAYMENT_AUTHORIZED);

    if (idempotencyKey) {
      saveIdempotent(`preauth:${orderId}:${idempotencyKey}`, order);
    }

    return order;
  }

  acquireProduct(orderId: string, idempotencyKey?: string) {
    if (idempotencyKey) {
      const cached = getIdempotent<Order>(`acquire:${orderId}:${idempotencyKey}`);
      if (cached) return cached;
    }

    const order = this.findById(orderId);

    if (
      ![
        OrderStatus.PAYMENT_AUTHORIZED,
      ].includes(order.status)
    ) {
      throw new BadRequestException('Invalid state for product acquisition');
    }

    this.updateStatus(order, OrderStatus.PRODUCT_ACQUISITION_STARTED);
    this.updateStatus(order, OrderStatus.PRODUCT_PENDING);

    if (idempotencyKey) {
      saveIdempotent(`acquire:${orderId}:${idempotencyKey}`, order);
    }

    return order;
  }

  settle(orderId: string, idempotencyKey?: string) {
    if (idempotencyKey) {
      const cached = getIdempotent<Order>(`settle:${orderId}:${idempotencyKey}`);
      if (cached) return cached;
    }

    const order = this.findById(orderId);

    this.settleOrder(order);

    if (idempotencyKey) {
      saveIdempotent(`settle:${orderId}:${idempotencyKey}`, order);
    }

    return order;
  }

  private updateStatus(order: Order, status: OrderStatus) {
    order.status = status;
    order.updatedAt = nowIso();
    this.ordersStore.save(order);
  }

  private settleOrder(order: Order) {
    if (order.status !== OrderStatus.PRODUCT_ACQUIRED) {
      throw new BadRequestException('Invalid state for settlement');
    }

    this.updateStatus(order, OrderStatus.COMPLETED);
    order.invoice = {
      id: `invoice-${order.id}`,
      amountMinor: order.totalAmountMinor,
      currency: order.currency,
      issuedAt: order.updatedAt,
    };
    this.ordersStore.save(order);
  }
}
