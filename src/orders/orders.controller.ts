import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { AcquireProductDto } from './dto/acquire-product.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { PreauthDto } from './dto/preauth.dto';
import { OrdersService } from './orders.service';

@Controller('v4/orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  create(@Body() dto: CreateOrderDto) {
    return this.ordersService.create(dto);
  }

  @Get()
  findAll() {
    return this.ordersService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ordersService.poll(id);
  }

  @Post(':id/authorize')
  authorize(@Param('id') id: string, @Body() dto: PreauthDto) {
    return this.ordersService.preAuthorize(id, dto.idempotencyKey);
  }

  @Put(':id/acquire')
  acquire(@Param('id') id: string, @Body() dto: AcquireProductDto) {
    return this.ordersService.acquireProduct(id, dto.idempotencyKey);
  }
}
