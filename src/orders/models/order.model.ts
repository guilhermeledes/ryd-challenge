import { Currency } from '../../shared/domain/money';
import { OrderStatus } from '../../shared/domain/order-status';

export interface Invoice {
  id: string;
  amountMinor: number;
  currency: Currency;
  issuedAt: string;
}

export interface Order {
  id: string;
  poiId: string;
  productType: 'fuel' | 'ev';
  quantity: number;
  unitPriceMinor: number;
  totalAmountMinor: number;
  discountPercent: number;
  discountAmountMinor: number;
  amountDueMinor: number;
  currency: Currency;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  businessDate: string;
  vehicleId?: string;
  authorizedAmountMinor?: number;
  authorizedBusinessDate?: string;
  odometer?: number;
  odometerUpdatedAt?: string;
  invoice?: Invoice;
}
