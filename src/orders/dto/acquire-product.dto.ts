import { IsOptional, IsString } from 'class-validator';

export class AcquireProductDto {
  @IsOptional()
  @IsString()
  idempotencyKey?: string;
}
