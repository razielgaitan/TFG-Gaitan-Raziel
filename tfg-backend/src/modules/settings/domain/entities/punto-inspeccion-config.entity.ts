import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('puntos_inspeccion_config')
export class PuntoInspeccionConfig {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  descripcion!: string;

  @Column({ default: 0 })
  orden!: number;

  @Column({ default: true })
  activo!: boolean;

  @CreateDateColumn()
  fecha_creacion!: Date;
}
