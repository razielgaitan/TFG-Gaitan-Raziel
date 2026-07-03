import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { OrdenTrabajo } from './orden-trabajo.entity';
import { PuntoInspeccion } from './punto-inspeccion.entity';

@Entity('inspecciones_finales')
export class InspeccionFinal {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true })
  orden_trabajo_id!: string;

  @ManyToOne(() => OrdenTrabajo, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orden_trabajo_id' })
  orden_trabajo!: OrdenTrabajo;

  @OneToMany(() => PuntoInspeccion, (p) => p.inspeccion, { cascade: true })
  puntos!: PuntoInspeccion[];

  @Column({ default: false })
  completada!: boolean;

  @Column({ type: 'uuid', nullable: true })
  completada_por_id!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  fecha_completada!: Date | null;

  @CreateDateColumn()
  fecha_creacion!: Date;
}
