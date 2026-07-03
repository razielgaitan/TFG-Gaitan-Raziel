import { Usuario } from 'src/modules/iam/domain/entities/usuario.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TipoTarea } from 'src/modules/settings/domain/entities/tipo-tarea.entity';

@Entity('etapas')
export class Etapa {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  nombre!: string;

  @Column({ default: '#cccccc' })
  color!: string;

  @Column({ type: 'int' })
  orden!: number;

  @Column({ default: false })
  es_predeterminada!: boolean;

  @Column({ default: false })
  es_bloqueante!: boolean;

  @Column({ default: false })
  notifica_cliente!: boolean;

  @Column({ type: 'uuid', nullable: true })
  encargado_id!: string | null;

  @ManyToOne(() => Usuario, {
    nullable: true,
    onDelete: 'SET NULL',
    eager: false,
  })
  @JoinColumn({ name: 'encargado_id' })
  encargado!: Usuario | null;

  @OneToMany(() => TipoTarea, (tt) => tt.etapa)
  tipos_tarea!: TipoTarea[];

  @CreateDateColumn({ name: 'fecha_creacion' })
  fecha_creacion!: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion' })
  fecha_actualizacion!: Date;
}
