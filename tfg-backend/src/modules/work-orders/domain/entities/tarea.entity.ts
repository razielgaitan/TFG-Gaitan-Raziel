import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { OrdenTrabajo } from './orden-trabajo.entity';
import { Presupuesto } from 'src/modules/quotes/domain/entities/presupuesto.entity';
import { Usuario } from 'src/modules/iam/domain/entities/usuario.entity';
import { TipoTarea } from 'src/modules/settings/domain/entities/tipo-tarea.entity';
import { Pieza } from 'src/modules/settings/domain/entities/pieza.entity';
import { EstadoTarea } from '../enums/estado-tarea.enum';

@Entity('tareas')
export class Tarea {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', nullable: true })
  @Index()
  orden_trabajo_id!: string | null;

  @ManyToOne(() => OrdenTrabajo, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'orden_trabajo_id' })
  orden_trabajo!: OrdenTrabajo;

  @Column({ type: 'uuid', nullable: true })
  presupuesto_id!: string | null;

  @ManyToOne(() => Presupuesto, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'presupuesto_id' })
  presupuesto!: Presupuesto | null;

  @Column({ type: 'uuid', nullable: true })
  tipo_tarea_id!: string | null;

  @ManyToOne(() => TipoTarea, { nullable: true })
  @JoinColumn({ name: 'tipo_tarea_id' })
  tipo_tarea!: TipoTarea | null;

  @Column({ type: 'uuid', nullable: true })
  pieza_id!: string | null;

  @ManyToOne(() => Pieza, { nullable: true })
  @JoinColumn({ name: 'pieza_id' })
  pieza!: Pieza | null;

  @Column({ name: 'asignado_por_id', type: 'uuid', nullable: true })
  asignado_por!: string | null;

  @ManyToOne(() => Usuario, { nullable: true })
  @JoinColumn({ name: 'asignado_por_id' })
  asignado_por_usuario!: Usuario | null;

  @Column({ type: 'uuid', nullable: true })
  operario_id!: string | null;

  @ManyToOne(() => Usuario, { nullable: true })
  @JoinColumn({ name: 'operario_id' })
  operario!: Usuario | null;

  @Column({ name: 'revisado_por_id', type: 'uuid', nullable: true })
  revisado_por!: string | null;

  @ManyToOne(() => Usuario, { nullable: true })
  @JoinColumn({ name: 'revisado_por_id' })
  revisado_por_usuario!: Usuario | null;

  @Column({
    type: 'enum',
    enum: EstadoTarea,
    default: EstadoTarea.PENDIENTE,
  })
  estado!: EstadoTarea;

  @Column({ type: 'text', nullable: true })
  descripcion!: string | null;

  @Column({ type: 'text', nullable: true })
  motivo_rechazo!: string | null;

  @Column({ type: 'timestamp', nullable: true })
  inicio_ejecucion!: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  fin_ejecucion!: Date | null;

  @Column({ type: 'int', nullable: true })
  tiempo_ejecucion!: number | null;

  @Column({ type: 'jsonb', nullable: true, default: null })
  urls_evidencia!: string[] | null;

  @Column({ type: 'timestamp', nullable: true })
  fecha_revision!: Date | null;

  @CreateDateColumn()
  fecha_creacion!: Date;

  @UpdateDateColumn()
  fecha_actualizacion!: Date;
}
