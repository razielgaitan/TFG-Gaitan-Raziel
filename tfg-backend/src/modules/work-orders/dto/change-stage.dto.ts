import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class ChangeStageDto {
  @IsUUID()
  @IsNotEmpty()
  targetStageId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;

  @IsUUID()
  @IsOptional()
  locationId?: string;
}
