import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export interface WorkshopConfig {
  primaryColor?: string;
  whatsappMessage?: string;
  workingHours?: string;
  workDayStart?: number;
  workDayEnd?: number;
  workingDays?: number[];
  openTime?: string;
  closeTime?: string;
}

@Entity('taller_config')
export class TallerConfig {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  nombre_empresa!: string;

  @Column({ nullable: true })
  cuit!: string;

  @Column({ nullable: true })
  direccion!: string;

  @Column({ nullable: true })
  logo_url!: string;

  @Column({ type: 'jsonb', default: {} })
  config!: WorkshopConfig;

  @CreateDateColumn()
  fecha_creacion!: Date;

  @UpdateDateColumn()
  fecha_actualizacion!: Date;
}
