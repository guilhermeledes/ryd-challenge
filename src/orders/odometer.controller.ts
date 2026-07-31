import { Body, Controller, Param, Patch } from '@nestjs/common';
import { UpdateOdometerDto } from './dto/update-odometer.dto';
import { OrdersService } from './orders.service';

@Controller('events/fastlane-topup')
export class OdometerController {
  constructor(private readonly ordersService: OrdersService) {}

  @Patch(':orderId')
  update(@Param('orderId') orderId: string, @Body() dto: UpdateOdometerDto) {
    return this.ordersService.updateOdometer(orderId, dto.odometer);
  }
}
