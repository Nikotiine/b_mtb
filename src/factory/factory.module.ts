import { Module } from '@nestjs/common';
import { FactoryController } from './factory.controller.js';
import { FactoryService } from './factory.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Factory } from '../database/entity/factory.entity.js';

@Module({
  controllers: [FactoryController],
  providers: [FactoryService],
  imports: [TypeOrmModule.forFeature([Factory])],
})
export class FactoryModule {}
