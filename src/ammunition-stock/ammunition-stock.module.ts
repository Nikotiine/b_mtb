import { Module } from '@nestjs/common';
import { AmmunitionStockService } from './ammunition-stock.service.js';
import { AmmunitionStockController } from './ammunition-stock.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AmmunitionStock } from '../database/entity/ammuinition-stock.entity.js';

@Module({
  providers: [AmmunitionStockService],
  controllers: [AmmunitionStockController],
  imports: [TypeOrmModule.forFeature([AmmunitionStock])],
})
export class AmmunitionStockModule {}
