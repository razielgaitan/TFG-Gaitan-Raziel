import { IsOptional, IsIn, IsString } from 'class-validator';
import { PaginationDto } from 'src/common/dto/pagination.dto';

const SORTABLE_COLUMNS = [
  'patente',
  'marca',
  'modelo',
  'anio',
  'fecha_creacion',
] as const;
type VehicleSortColumn = (typeof SORTABLE_COLUMNS)[number];

export class ListVehiclesDto extends PaginationDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsIn(SORTABLE_COLUMNS)
  sortBy?: VehicleSortColumn = 'fecha_creacion';
}
