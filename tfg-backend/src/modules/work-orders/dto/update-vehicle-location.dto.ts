import { IsUUID, IsNotEmpty } from 'class-validator';

export class UpdateLocationDto {
  @IsUUID()
  @IsNotEmpty()
  locationId!: string;
}
