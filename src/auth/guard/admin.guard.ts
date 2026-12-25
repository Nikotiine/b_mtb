import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { UserDto } from '../dto/user.dto.js';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user?: UserDto }>();
    const roles = request.user?.realm_access?.roles;
    if (!Array.isArray(roles) || !roles.includes('MTB_ADMIN')) {
      throw new ForbiddenException();
    }
    return true;
  }
}
