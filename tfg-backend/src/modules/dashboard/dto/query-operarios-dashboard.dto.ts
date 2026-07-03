import { IsDateString, IsOptional } from 'class-validator';

export class QueryOperariosDashboardDto {
  @IsDateString()
  @IsOptional()
  desde?: string;

  @IsDateString()
  @IsOptional()
  hasta?: string;
}
