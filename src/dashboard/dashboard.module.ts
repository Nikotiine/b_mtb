import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ShootingPractice } from '../database/entity/shooting-practice.entity.js';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([ShootingPractice])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
