import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
} from 'typeorm';
import { Cliente } from '../../../clients/domain/entities/cliente.entity';
import { VehicleBrand } from '../enums/vehicle-brand.enum';

@Entity('vehiculos')
@Unique(['patente'])
export class Vehiculo {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  @Index()
  patente!: string;

  @Column({ type: 'enum', enum: VehicleBrand })
  marca!: VehicleBrand;

  @Column()
  modelo!: string;

  @Column({ nullable: true })
  anio!: number;

  @Column({ nullable: true })
  color!: string;

  @Column({ nullable: true })
  numero_chasis!: string;

  @ManyToOne(() => Cliente, (cliente) => cliente.vehiculos, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'cliente_id' })
  cliente!: Cliente;

  @Column({ name: 'cliente_id' })
  cliente_id!: string;

  @CreateDateColumn()
  fecha_creacion!: Date;

  @UpdateDateColumn()
  fecha_actualizacion!: Date;
}
