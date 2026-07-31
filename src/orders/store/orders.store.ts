import { Injectable } from '@nestjs/common';
import { Order } from '../models/order.model';

@Injectable()
export class OrdersStore {
  private readonly orders = new Map<string, Order>();

  save(order: Order): Order {
    this.orders.set(order.id, order);
    return order;
  }

  getById(id: string): Order | undefined {
    return this.orders.get(id);
  }

  getAll(): Order[] {
    return [...this.orders.values()];
  }
}
