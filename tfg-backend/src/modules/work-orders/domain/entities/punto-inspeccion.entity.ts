import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { InspeccionFinal } from './inspeccion-final.entity';
import { ResultadoPunto } from '../enums/resultado-punto.enum';

@Entity('puntos_inspeccion')
@Unique(['inspeccion_id', 'config_id'])
export class PuntoInspeccion {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  inspeccion_id!: string;

  @ManyToOne(() => InspeccionFinal, (i) => i.puntos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'inspeccion_id' })
  inspeccion!: InspeccionFinal;

  @Column({ type: 'uuid' })
  config_id!: string;

  @Column({ type: 'enum', enum: ResultadoPunto })
  resultado!: ResultadoPunto;

  @Column({ type: 'text', nullable: true })
  nota!: string | null;

  @Column({ type: 'uuid', nullable: true })
  resuelto_por_id!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  fecha_resolucion!: Date | null;
}
