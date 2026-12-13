import { Module } from '@nestjs/common';
import { OpticService } from './optic.service.js';
import { OpticController } from './optic.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Optic } from '../database/entity/optic.entity.js';

@Module({
  providers: [OpticService],
  controllers: [OpticController],
  imports: [TypeOrmModule.forFeature([Optic])],
})
export class OpticModule {}
