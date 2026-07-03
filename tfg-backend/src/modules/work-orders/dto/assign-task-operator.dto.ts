import { IsUUID, IsOptional } from 'class-validator';

export class AssignTaskOperatorDto {
  @IsUUID()
  @IsOptional()
  operatorId!: string | null;
}
