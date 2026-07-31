import { Controller, Get, Param } from '@nestjs/common';
import { PoiService } from './poi.service';

@Controller('v4/pois')
export class PoiController {
  constructor(private readonly poiService: PoiService) {}

  @Get()
  findAll() {
    return this.poiService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.poiService.findById(id);
  }
}
