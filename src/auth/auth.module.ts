import { Module } from '@nestjs/common';
import { JwtAuthGuard } from './guard/jwt-auth.guard.js';
import { AdminGuard } from './guard/admin.guard.js';

@Module({
  providers: [JwtAuthGuard, AdminGuard],
  exports: [JwtAuthGuard, AdminGuard],
})
export class AuthModule {}
