import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { UserRole } from 'src/modules/iam/domain/enums/user-role.enum';
import { ROLES_KEY } from '../decorators/active-user.decorator';
import { ActiveUserData } from 'src/modules/iam/interfaces/active-user-data.interface';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const contextRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    // Si el endpoint no tiene roles definidos, dejamos pasar a cualquiera (que ya esté logueado)
    if (!contextRoles) {
      return true;
    }
    // Obtenemos el usuario que inyectó el AuthGuard
    const { user }: { user: ActiveUserData } = context
      .switchToHttp()
      .getRequest();

    return contextRoles.some((role) => user.rol === role);
  }
}
