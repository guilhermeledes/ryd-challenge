import { Module } from '@nestjs/common';
import { OrdersModule } from './orders/orders.module';
import { PoiModule } from './poi/poi.module';
import { SharedModule } from './shared/shared.module';

@Module({
  imports: [OrdersModule, PoiModule, SharedModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
