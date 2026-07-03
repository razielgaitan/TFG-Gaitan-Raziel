import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Vehiculo } from '../../../vehicles/domain/entities/vehiculo.entity';

@Entity('clientes')
export class Cliente {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  nombre_completo!: string;

  @Column()
  telefono!: string;

  @Column({ nullable: true })
  telefono_auxiliar!: string;

  @Column({ nullable: true })
  correo!: string;

  @Column({ nullable: true })
  domicilio!: string;

  @Column({ nullable: true })
  localidad!: string;

  @OneToMany(() => Vehiculo, (vehiculo) => vehiculo.cliente)
  vehiculos!: Vehiculo[];

  @CreateDateColumn()
  fecha_creacion!: Date;

  @UpdateDateColumn()
  fecha_actualizacion!: Date;
}
