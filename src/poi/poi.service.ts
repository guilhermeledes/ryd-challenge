import { Injectable, NotFoundException } from '@nestjs/common';
import { POIS } from './data/poi.data';

@Injectable()
export class PoiService {
  findAll() {
    return POIS;
  }

  findById(id: string) {
    const poi = POIS.find((p) => p.id === id);
    if (!poi) throw new NotFoundException('POI not found');
    return poi;
  }
}
