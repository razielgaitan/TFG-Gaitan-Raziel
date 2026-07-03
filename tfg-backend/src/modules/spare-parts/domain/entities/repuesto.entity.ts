import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { OrdenTrabajo } from 'src/modules/work-orders/domain/entities/orden-trabajo.entity';
import { Presupuesto } from 'src/modules/quotes/domain/entities/presupuesto.entity';
import { EstadoRepuesto } from '../enums/part-status.enum';
import { CategoriaRepuesto } from '../enums/categoria-repuesto.enum';

@Entity('repuestos')
export class Repuesto {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'orden_trabajo_id', type: 'uuid', nullable: true })
  @Index()
  orden_trabajo_id!: string | null;

  @ManyToOne(() => OrdenTrabajo, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'orden_trabajo_id' })
  orden_trabajo!: OrdenTrabajo | null;

  @Column({ name: 'presupuesto_id', type: 'uuid', nullable: true })
  @Index()
  presupuesto_id!: string | null;

  @ManyToOne(() => Presupuesto, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'presupuesto_id' })
  presupuesto!: Presupuesto | null;

  @Column({ type: 'enum', enum: CategoriaRepuesto, nullable: true })
  categoria!: CategoriaRepuesto | null;

  @Column({ name: 'nro_repuesto', length: 20, default: '0' })
  nro_repuesto!: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  descripcion!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  marca!: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 1 })
  cantidad!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  precio_unitario!: number | null;

  @Column({
    type: 'enum',
    enum: EstadoRepuesto,
    default: EstadoRepuesto.PENDIENTE,
  })
  estado!: EstadoRepuesto;

  @Column({ type: 'boolean', default: false })
  es_bloqueante!: boolean;

  @Column({ type: 'boolean', default: false })
  separado!: boolean;

  @Column({ type: 'date', nullable: true })
  fecha_estimada_llegada!: Date | null;

  @Column({ type: 'date', nullable: true })
  fecha_remito!: Date | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  nro_remito!: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  proveedor!: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  compania!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  nro_siniestro!: string | null;

  @Column({ type: 'text', nullable: true })
  notas!: string | null;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fecha_creacion!: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion' })
  fecha_actualizacion!: Date;
}
