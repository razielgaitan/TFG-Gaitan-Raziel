import { IsArray, IsInt, IsUUID, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class StageOrderItemDto {
  @IsUUID()
  id!: string;

  @IsInt()
  @Min(0)
  order!: number;
}

export class ReorderStagesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StageOrderItemDto)
  stages!: StageOrderItemDto[];
}
