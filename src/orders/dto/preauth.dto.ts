import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

export class PreauthDto {
  @IsString()
  @IsNotEmpty()
  idempotencyKey!: string;

  @IsString()
  @IsNotEmpty()
  vehicleId!: string;

  @IsInt()
  @Min(1)
  amountMinor!: number;
}
