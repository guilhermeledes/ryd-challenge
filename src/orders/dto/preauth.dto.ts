import { IsOptional, IsString } from 'class-validator';

export class PreauthDto {
  @IsOptional()
  @IsString()
  idempotencyKey?: string;
}
