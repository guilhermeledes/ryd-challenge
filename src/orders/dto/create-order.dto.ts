import { IsIn, IsNumber, IsPositive, IsString } from 'class-validator';

export class CreateOrderDto {
  @IsString()
  poiId!: string;

  @IsIn(['fuel', 'ev'])
  productType!: 'fuel' | 'ev';

  @IsNumber()
  @IsPositive()
  quantity!: number;
}
