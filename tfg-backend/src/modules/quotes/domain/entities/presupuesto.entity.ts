import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { Repuesto } from 'src/modules/spare-parts/domain/entities/repuesto.entity';
import { Vehiculo } from 'src/modules/vehicles/domain/entities/vehiculo.entity';
import { Usuario } from 'src/modules/iam/domain/entities/usuario.entity';
import { EstadoPresupuesto } from '../enums/estado-presupuesto.enum';

@Entity('presupuestos')
export class Presupuesto {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'numero_presupuesto', length: 20 })
  @Index()
  numero_presupuesto!: string;

  @Column({ name: 'vehiculo_id', type: 'uuid' })
  vehiculo_id!: string;

  @ManyToOne(() => Vehiculo, { onDelete: 'CASCADE', eager: false })
  @JoinColumn({ name: 'vehiculo_id' })
  vehiculo!: Vehiculo;

  @Column({ name: 'creado_por', type: 'uuid', nullable: true })
  creado_por!: string | null;

  @ManyToOne(() => Usuario, {
    nullable: true,
    onDelete: 'SET NULL',
    eager: false,
  })
  @JoinColumn({ name: 'creado_por' })
  creadoPor!: Usuario | null;

  @Column({
    name: 'estado',
    type: 'enum',
    enum: EstadoPresupuesto,
    default: EstadoPresupuesto.BORRADOR,
  })
  estado!: EstadoPresupuesto;

  @Column({ name: 'es_siniestro', type: 'boolean', default: false })
  es_siniestro!: boolean;

  @Column({ name: 'compania_seguro', type: 'varchar', nullable: true })
  compania_seguro!: string | null;

  @Column({ name: 'numero_siniestro', type: 'varchar', nullable: true })
  numero_siniestro!: string | null;

  @Column({ name: 'numero_cleas', type: 'varchar', nullable: true })
  numero_cleas!: string | null;

  @Column({ name: 'plazo_validez', type: 'int', nullable: true })
  plazo_validez!: number | null;

  @Column({
    name: 'mo_chapa',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  mo_chapa!: number;

  @Column({
    name: 'mo_mecanica',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  mo_mecanica!: number;

  @Column({
    name: 'pintura',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  pintura!: number;

  @Column({
    name: 'repuestos',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  repuestos!: number;

  @Column({
    name: 'varios',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  varios!: number;

  @Column({
    name: 'importe_total',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  importe_total!: number;

  @Column({ name: 'observaciones', type: 'text', nullable: true })
  observaciones!: string | null;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fecha_creacion!: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion' })
  fecha_actualizacion!: Date;

  @OneToMany(() => Repuesto, (r) => r.presupuesto, { cascade: false })
  repuesto_items!: Repuesto[];

  //propiedad virtual
  orden_trabajo?:
    | import('src/modules/work-orders/domain/entities/orden-trabajo.entity').OrdenTrabajo
    | null;
}
