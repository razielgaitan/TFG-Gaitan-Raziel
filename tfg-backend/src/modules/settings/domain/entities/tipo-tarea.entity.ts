import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Etapa } from 'src/modules/work-orders/domain/entities/etapa.entity';

@Entity('tipos_tarea')
export class TipoTarea {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 100 })
  nombre!: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  abreviatura!: string | null;

  @Column({ length: 20, default: '#cccccc' })
  color!: string;

  @Column({ type: 'int', default: 0 })
  orden!: number;

  @Column({ type: 'uuid', nullable: true })
  etapa_id!: string | null;

  @ManyToOne(() => Etapa, (e) => e.tipos_tarea, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'etapa_id' })
  etapa!: Etapa | null;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fecha_creacion!: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion' })
  fecha_actualizacion!: Date;
}
