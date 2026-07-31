import { Module } from '@nestjs/common';
import { PoiModule } from '../poi/poi.module';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { OdometerController } from './odometer.controller';
import { OrdersStore } from './store/orders.store';

@Module({
  imports: [PoiModule],
  controllers: [OrdersController, OdometerController],
  providers: [OrdersService, OrdersStore],
})
export class OrdersModule {}
