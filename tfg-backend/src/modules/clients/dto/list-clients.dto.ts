import { IsOptional, IsIn, IsString } from 'class-validator';
import { PaginationDto } from 'src/common/dto/pagination.dto';

const SORTABLE_COLUMNS = [
  'nombre_completo',
  'fecha_creacion',
  'correo',
  'telefono',
] as const;
type ClientSortColumn = (typeof SORTABLE_COLUMNS)[number];

export class ListClientsDto extends PaginationDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsIn(SORTABLE_COLUMNS)
  sortBy?: ClientSortColumn = 'fecha_creacion';
}
