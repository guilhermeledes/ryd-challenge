import { Injectable } from '@nestjs/common';
import { Currency } from '../../shared/domain/money';
import { Order } from '../models/order.model';

export const DAILY_FLEET_SPEND_CAP_MINOR = 8_000;

@Injectable()
export class OrdersStore {
  private readonly orders = new Map<string, Order>();
  private readonly authorizedSpend = new Map<string, number>();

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

  reserveAuthorizedSpend(
    vehicleId: string,
    businessDate: string,
    currency: Currency,
    amountMinor: number,
  ): boolean {
    const key = `${vehicleId}:${businessDate}:${currency}`;
    const currentSpend = this.authorizedSpend.get(key) ?? 0;
    const nextSpend = currentSpend + amountMinor;

    if (nextSpend > DAILY_FLEET_SPEND_CAP_MINOR) {
      return false;
    }

    this.authorizedSpend.set(key, nextSpend);
    return true;
  }

  getAuthorizedSpend(
    vehicleId: string,
    businessDate: string,
    currency: Currency,
  ): number {
    return (
      this.authorizedSpend.get(`${vehicleId}:${businessDate}:${currency}`) ?? 0
    );
  }
}
