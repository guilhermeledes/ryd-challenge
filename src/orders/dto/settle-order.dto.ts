import { IsOptional, IsString } from 'class-validator';

export class SettleOrderDto {
  @IsOptional()
  @IsString()
  idempotencyKey?: string;
}
