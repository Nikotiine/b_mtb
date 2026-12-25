import { Module } from '@nestjs/common';
import { AmmunitionService } from './ammunition.service.js';
import { AmmunitionController } from './ammunition.controller.js';
import { Ammunition } from '../database/entity/ammunition.entity.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Factory } from '../database/entity/factory.entity.js';
import { Caliber } from '../database/entity/caliber.entity.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  providers: [AmmunitionService],
  controllers: [AmmunitionController],
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([Ammunition, Factory, Caliber]),
  ],
})
export class AmmunitionModule {}
