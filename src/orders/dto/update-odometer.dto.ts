import { IsNumber, Min } from 'class-validator';

export class UpdateOdometerDto {
  @IsNumber()
  @Min(0)
  odometer!: number;
}
