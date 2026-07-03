import { IsOptional, IsString } from 'class-validator';

export class CancelTurnoDto {
  @IsString()
  @IsOptional()
  observaciones?: string;
}
