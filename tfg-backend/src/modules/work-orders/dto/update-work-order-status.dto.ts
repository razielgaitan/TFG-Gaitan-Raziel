import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { WorkOrderStatus } from '../domain/enums/work-order-status.enum';

export class UpdateWorkOrderStatusDto {
  @IsEnum(WorkOrderStatus)
  status!: WorkOrderStatus;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  notes?: string;
}
