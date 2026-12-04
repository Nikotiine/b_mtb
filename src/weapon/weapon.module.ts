import { Module } from '@nestjs/common';
import { WeaponController } from './weapon.controller.js';
import { WeaponService } from './weapon.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Weapon } from '../database/entity/weapon.entity.js';

@Module({
  controllers: [WeaponController],
  providers: [WeaponService],
  imports: [TypeOrmModule.forFeature([Weapon])],
})
export class WeaponModule {}
