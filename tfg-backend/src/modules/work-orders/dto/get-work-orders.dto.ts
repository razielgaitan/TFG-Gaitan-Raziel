import { IsOptional, IsString, IsEnum } from 'class-validator';
import { WorkOrderFilterStatus } from '../domain/enums/work-order-filter-status.enum';

export class GetWorkOrdersDto {
  @IsEnum(WorkOrderFilterStatus)
  @IsOptional()
  status?: WorkOrderFilterStatus;

  @IsString()
  @IsOptional()
  search?: string;
}
