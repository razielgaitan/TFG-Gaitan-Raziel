import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Pieza } from './pieza.entity';

@Entity('secciones_vehiculo')
export class SeccionVehiculo {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 100 })
  nombre!: string;

  @Column({ type: 'int', default: 0 })
  orden!: number;

  @OneToMany(() => Pieza, (p) => p.seccion)
  piezas!: Pieza[];

  @CreateDateColumn({ name: 'fecha_creacion' })
  fecha_creacion!: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion' })
  fecha_actualizacion!: Date;
}
