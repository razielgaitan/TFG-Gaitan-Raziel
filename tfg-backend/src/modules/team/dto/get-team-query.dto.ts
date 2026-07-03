import { Transform } from 'class-transformer';
import { IsEnum, IsOptional } from 'class-validator';
import { UserRole } from 'src/modules/iam/domain/enums/user-role.enum';

export class GetTeamQueryDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (!value) return undefined;
    const raw = Array.isArray(value) ? value : String(value).split(',');
    return raw.map((r: string) => r.trim()).filter(Boolean);
  })
  @IsEnum(UserRole, { each: true })
  roles?: UserRole[];
}
