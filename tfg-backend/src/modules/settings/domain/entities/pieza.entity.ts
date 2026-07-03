import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { SeccionVehiculo } from './seccion-vehiculo.entity';

@Entity('piezas')
@Unique(['seccion_id', 'nombre'])
export class Pieza {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'seccion_id' })
  seccion_id!: string;

  @ManyToOne(() => SeccionVehiculo, (s) => s.piezas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'seccion_id' })
  seccion!: SeccionVehiculo;

  @Column({ length: 100 })
  nombre!: string;

  @Column({ type: 'int', default: 0 })
  orden!: number;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fecha_creacion!: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion' })
  fecha_actualizacion!: Date;
}
