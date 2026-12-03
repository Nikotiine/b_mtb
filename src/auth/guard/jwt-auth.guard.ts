import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { createRemoteJWKSet, type JWTPayload, jwtVerify } from 'jose';

const issuer = 'http://localhost:8080/realms/ma-table-balistique';

const JWKS = createRemoteJWKSet(
  new URL(`${issuer}/protocol/openid-connect/certs`),
);

@Injectable()
export class JwtAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const authorization = request.headers.authorization;

    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing access token');
    }

    const token = authorization.substring(7);

    try {
      const { payload } = await jwtVerify(token, JWKS, {
        issuer,
      });

      request.user = payload as JWTPayload;

      return true;
    } catch {
      throw new UnauthorizedException('Invalid access token');
    }
  }
}
