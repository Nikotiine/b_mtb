import { Module } from '@nestjs/common';
import { AmmunitionService } from './ammunition.service.js';
import { AmmunitionController } from './ammunition.controller.js';
import { Ammunition } from '../database/entity/ammunition.entity.js';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  providers: [AmmunitionService],
  controllers: [AmmunitionController],
  imports: [TypeOrmModule.forFeature([Ammunition])],
})
export class AmmunitionModule {}
