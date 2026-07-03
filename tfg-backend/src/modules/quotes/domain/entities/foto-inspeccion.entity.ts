import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  CreateDateColumn,
} from 'typeorm';
import { Presupuesto } from './presupuesto.entity';
import { Usuario } from 'src/modules/iam/domain/entities/usuario.entity';

@Entity('fotos_inspeccion')
export class FotoInspeccion {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  @Index()
  presupuesto_id!: string;

  @ManyToOne(() => Presupuesto, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'presupuesto_id' })
  presupuesto!: Presupuesto;

  @Column({ name: 'subida_por_id', type: 'uuid', nullable: true })
  subida_por!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'subida_por_id' })
  subida_por_usuario!: Usuario | null;

  @Column({ type: 'text' })
  url!: string;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fecha_creacion!: Date;
}
