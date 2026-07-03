import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { UserRole } from '../enums/user-role.enum';

@Entity('usuarios')
@Index('uq_usuario_correo_activo', ['correo'], {
  unique: true,
  where: '"fecha_eliminacion" IS NULL',
})
@Index('uq_usuario_nombre_usuario_activo', ['nombre_usuario'], {
  unique: true,
  where: '"fecha_eliminacion" IS NULL',
})
export class Usuario {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  nombre_completo!: string;

  @Column()
  correo!: string;

  @Column({ nullable: true })
  nombre_usuario?: string;

  @Column({ select: false })
  @Exclude()
  contrasena!: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.OPERARIO,
  })
  rol!: UserRole;

  @Column({ default: true })
  activo!: boolean;

  @Column({ nullable: true })
  ultimo_inicio_sesion!: Date;

  @Column({ nullable: true, select: false })
  @Exclude()
  currentRefreshToken?: string;

  @Column({ nullable: true, select: false })
  @Exclude()
  passwordResetToken?: string;

  @Column({ nullable: true })
  passwordResetExpiresAt?: Date;

  @CreateDateColumn()
  fecha_creacion!: Date;

  @UpdateDateColumn()
  fecha_actualizacion!: Date;

  @DeleteDateColumn({ nullable: true })
  fecha_eliminacion!: Date | null;
}
