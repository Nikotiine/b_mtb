import { Module } from '@nestjs/common';
import { WeaponController } from './weapon.controller.js';
import { WeaponService } from './weapon.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Weapon } from '../database/entity/weapon.entity.js';
import { Factory } from '../database/entity/factory.entity.js';
import { Caliber } from '../database/entity/caliber.entity.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  controllers: [WeaponController],
  providers: [WeaponService],
  imports: [AuthModule, TypeOrmModule.forFeature([Weapon, Factory, Caliber])],
})
export class WeaponModule {}
