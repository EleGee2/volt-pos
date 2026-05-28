import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';

@Injectable()
export class LocationGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context.switchToHttp().getRequest();
    if (!user?.locationId) {
      throw new ForbiddenException(
        'No active location selected. Call POST /auth/switch-location first.',
      );
    }
    return true;
  }
}
