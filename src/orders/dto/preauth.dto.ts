import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class PreauthDto {
  @IsOptional()
  @IsString()
  idempotencyKey?: string;

  @IsOptional()
  @IsString()
  vehicleId?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  amountMinor?: number;
}
