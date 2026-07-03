import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  ManyToMany,
  JoinColumn,
  JoinTable,
  Index,
} from 'typeorm';
import { Vehiculo } from 'src/modules/vehicles/domain/entities/vehiculo.entity';
import { Etapa } from './etapa.entity';
import { Usuario } from 'src/modules/iam/domain/entities/usuario.entity';
import { UbicacionTaller } from 'src/modules/settings/domain/entities/ubicacion-taller.entity';
import { WorkOrderStatus } from '../enums/work-order-status.enum';
import { Presupuesto } from 'src/modules/quotes/domain/entities/presupuesto.entity';
import { ElementoVehiculo } from '../enums/vehicle-item.enum';
import { ElementoPersonal } from '../enums/personal-item.enum';
import { PrioridadOrdenTrabajo } from '../enums/prioridad-orden-trabajo.enum';

@Entity('ordenes_trabajo')
export class OrdenTrabajo {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    type: 'enum',
    enum: PrioridadOrdenTrabajo,
    default: PrioridadOrdenTrabajo.MEDIA,
  })
  prioridad!: PrioridadOrdenTrabajo;

  @ManyToOne(() => Etapa, { nullable: true })
  @JoinColumn({ name: 'etapa_actual_id' })
  etapa_actual!: Etapa | null;

  @Column({ name: 'etapa_actual_id', type: 'uuid', nullable: true })
  etapa_actual_id!: string | null;

  @Column({
    type: 'enum',
    enum: WorkOrderStatus,
    nullable: true,
  })
  estado!: WorkOrderStatus | null;

  @Column({ type: 'varchar', nullable: true })
  nivel_combustible!: string | null;

  @Column({ type: 'int', nullable: true })
  kilometraje!: number;

  @Column({ type: 'text', nullable: true })
  descripcion!: string;

  @Column({ type: 'timestamp', nullable: true })
  fecha_estimada_entrega!: Date;

  @ManyToOne(() => Vehiculo, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'vehiculo_id' })
  vehiculo!: Vehiculo;

  @Column({ name: 'vehiculo_id' })
  vehiculo_id!: string;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fecha_creacion!: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion' })
  fecha_actualizacion!: Date;

  @Column({ type: 'timestamp', nullable: true })
  fecha_finalizacion!: Date | null;

  @Column({ nullable: true })
  compania_seguro!: string;

  @Column({ name: 'numero_siniestro', type: 'varchar', nullable: true })
  numero_siniestro!: string | null;

  @Column({ type: 'boolean', default: false })
  es_siniestro!: boolean;

  @Column({ type: 'boolean', nullable: true, default: null })
  tarjeta_verde!: boolean | null;

  @Column({ type: 'boolean', default: false })
  vehiculo_lavado!: boolean;

  @Column({ name: 'creado_por', type: 'uuid', nullable: true })
  creado_por!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'creado_por' })
  creadoPor!: Usuario | null;

  @ManyToMany(() => Usuario, { cascade: false })
  @JoinTable({
    name: 'orden_trabajo_operarios',
    joinColumn: { name: 'orden_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'operario_id', referencedColumnName: 'id' },
  })
  operarios!: Usuario[];

  @Column({ name: 'ubicacion_actual_id', type: 'uuid', nullable: true })
  ubicacion_actual_id!: string | null;

  @ManyToOne(() => UbicacionTaller, {
    nullable: true,
    onDelete: 'SET NULL',
    eager: false,
  })
  @JoinColumn({ name: 'ubicacion_actual_id' })
  ubicacion_actual!: UbicacionTaller | null;

  @Column({ name: 'presupuesto_id', type: 'uuid', nullable: true })
  presupuesto_id!: string | null;

  @ManyToOne(() => Presupuesto, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'presupuesto_id' })
  presupuesto!: Presupuesto | null;

  @Column({ type: 'jsonb', default: [] })
  elementos_vehiculo: ElementoVehiculo[] = [];

  @Column({ type: 'jsonb', default: [] })
  elementos_personales: ElementoPersonal[] = [];

  @Column({ type: 'int', nullable: true })
  @Index()
  numero_orden!: number | null;
}
