import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Vehiculo } from 'src/modules/vehicles/domain/entities/vehiculo.entity';
import { EstadoTurno } from '../enums/estado-turno.enum';
import { PrioridadTurno } from '../enums/prioridad-turno.enum';
import { TipoTurno } from '../enums/tipo-turno.enum';

@Entity('turnos')
export class Turno {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'date' })
  fecha!: Date;

  @Column({ type: 'varchar', length: 8, nullable: true })
  hora!: string | null;

  @Column({ type: 'text', nullable: true })
  observaciones!: string | null;

  @Column({
    type: 'enum',
    enum: PrioridadTurno,
    default: PrioridadTurno.NORMAL,
  })
  prioridad!: PrioridadTurno;

  @Column({ type: 'enum', enum: TipoTurno })
  tipo!: TipoTurno;

  @Column({ type: 'enum', enum: EstadoTurno, default: EstadoTurno.CONFIRMADO })
  estado!: EstadoTurno;

  @Column({ type: 'uuid' })
  vehiculo_id!: string;

  @ManyToOne(() => Vehiculo, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'vehiculo_id' })
  vehiculo!: Vehiculo;

  @Column({ type: 'timestamp', nullable: true })
  fecha_cancelacion!: Date | null;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fecha_creacion!: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion' })
  fecha_actualizacion!: Date;
}
