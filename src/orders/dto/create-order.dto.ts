import {
  IsIn,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateOrderDto {
  @IsString()
  poiId!: string;

  @IsIn(['fuel', 'ev'])
  productType!: 'fuel' | 'ev';

  @IsNumber()
  @IsPositive()
  quantity!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  voucherPercent?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  odometer?: number;
}
