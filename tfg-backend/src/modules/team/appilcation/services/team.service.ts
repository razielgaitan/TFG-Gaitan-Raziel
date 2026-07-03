import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Usuario } from 'src/modules/iam/domain/entities/usuario.entity';
import { In, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateEmployeeDto } from '../../dto/create-employee.dto';
import { HashingService } from 'src/modules/iam/application/services/hashing.service';
import { UpdateEmployeeDto } from '../../dto/update-employee.dto';
import { ActiveUserData } from 'src/modules/iam/interfaces/active-user-data.interface';
import { UserRole } from 'src/modules/iam/domain/enums/user-role.enum';

@Injectable()
export class TeamService {
  constructor(
    @InjectRepository(Usuario)
    private readonly userRepository: Repository<Usuario>,
    private readonly hashingService: HashingService,
  ) {}

  async findAll(roles?: UserRole[]) {
    return this.userRepository.find({
      where: {
        ...(roles && roles.length > 0 ? { rol: In(roles) } : {}),
        activo: roles && roles.length > 0 ? true : undefined,
      },
      order: { fecha_creacion: 'DESC' },
    });
  }

  async create(caller: ActiveUserData, dto: CreateEmployeeDto) {
    if (caller.rol === UserRole.ADMINISTRADOR && dto.rol === UserRole.DUEÑO) {
      throw new ForbiddenException(
        'Un Administrador no puede crear usuarios con rol Dueño',
      );
    }

    const existingUser = await this.userRepository.findOne({
      where: { correo: dto.correo },
    });
    if (existingUser) {
      throw new ConflictException('Ya existe un usuario con este correo');
    }

    const existingUsername = await this.userRepository.findOne({
      where: { nombre_usuario: dto.nombreUsuario },
    });
    if (existingUsername) {
      throw new ConflictException(
        'Ya existe un usuario con este nombre de usuario',
      );
    }

    const newUser = this.userRepository.create({
      nombre_completo: dto.nombreCompleto,
      correo: dto.correo,
      nombre_usuario: dto.nombreUsuario,
      rol: dto.rol,
      contrasena: await this.hashingService.hash(dto.contrasena),
      activo: true,
    });

    return this.userRepository.save(newUser);
  }

  async toggleStatus(userActive: ActiveUserData, id: string) {
    if (userActive.sub === id) {
      throw new ConflictException('No puedes cambiar tu propio estado');
    }
    const user = await this.userRepository.findOne({
      where: { id },
    });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    if (
      userActive.rol === UserRole.ADMINISTRADOR &&
      user.rol === UserRole.DUEÑO
    ) {
      throw new ForbiddenException(
        'Un Administrador no puede modificar la cuenta de un dueño',
      );
    }

    user.activo = !user.activo;
    await this.userRepository.save(user);
    return user;
  }

  async updateEmployee(
    caller: ActiveUserData,
    id: string,
    dto: UpdateEmployeeDto,
  ) {
    const employee = await this.userRepository.findOne({
      where: { id },
    });

    if (!employee) {
      throw new NotFoundException('Empleado no encontrado');
    }

    if (
      caller.rol === UserRole.ADMINISTRADOR &&
      employee.rol === UserRole.DUEÑO
    ) {
      throw new ForbiddenException(
        'Un Administrador no puede modificar la cuenta de un dueño',
      );
    }

    if (caller.rol === UserRole.ADMINISTRADOR && dto.rol === UserRole.DUEÑO) {
      throw new ForbiddenException(
        "Un Administrador no puede asignar el rol 'Dueño'",
      );
    }

    if (dto.correo && dto.correo !== employee.correo) {
      const emailTaken = await this.userRepository.findOne({
        where: { correo: dto.correo },
      });
      if (emailTaken) {
        throw new ConflictException('Ya existe un usuario con este correo');
      }
    }

    if (dto.nombreCompleto !== undefined)
      employee.nombre_completo = dto.nombreCompleto;
    if (dto.correo !== undefined) employee.correo = dto.correo;
    if (dto.nombreUsuario !== undefined)
      employee.nombre_usuario = dto.nombreUsuario;
    if (dto.rol !== undefined) employee.rol = dto.rol;
    await this.userRepository.save(employee);

    return this.userRepository.findOne({
      where: { id },
    });
  }

  async remove(caller: ActiveUserData, id: string) {
    if (caller.sub === id) {
      throw new ConflictException('No puedes eliminarte a ti mismo');
    }

    const employee = await this.userRepository.findOne({
      where: { id },
    });

    if (!employee) {
      throw new NotFoundException('Empleado no encontrado');
    }

    if (
      caller.rol === UserRole.ADMINISTRADOR &&
      employee.rol === UserRole.DUEÑO
    ) {
      throw new ForbiddenException(
        'Un Administrador no puede eliminar a un dueño',
      );
    }

    await this.userRepository.softDelete(id);

    return {
      message: `Usuario ${employee.nombre_completo} eliminado correctamente`,
    };
  }
}
