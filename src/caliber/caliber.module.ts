import { Module } from '@nestjs/common';
import { CaliberController } from './caliber.controller.js';
import { CaliberService } from './caliber.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Caliber } from '../database/entity/caliber.entity.js';

@Module({
  controllers: [CaliberController],
  providers: [CaliberService],
  imports: [TypeOrmModule.forFeature([Caliber])],
})
export class CaliberModule {}
