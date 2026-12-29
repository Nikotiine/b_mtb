import { Module } from '@nestjs/common';
import { OpticService } from './optic.service.js';
import { OpticController } from './optic.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Optic } from '../database/entity/optic.entity.js';
import { Factory } from '../database/entity/factory.entity.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  providers: [OpticService],
  controllers: [OpticController],
  imports: [AuthModule, TypeOrmModule.forFeature([Optic, Factory])],
})
export class OpticModule {}
