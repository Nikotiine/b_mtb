import { Module } from '@nestjs/common';
import { ShootingPracticeService } from './shooting-practice.service.js';
import { ShootingPracticeController } from './shooting-practice.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserSetup } from '../database/entity/user-setup.entity.js';
import { ShootingPractice } from '../database/entity/shooting-practice.entity.js';

@Module({
  providers: [ShootingPracticeService],
  controllers: [ShootingPracticeController],
  imports: [TypeOrmModule.forFeature([ShootingPractice])],
})
export class ShootingPracticeModule {}
