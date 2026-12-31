import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { typeOrmAsyncConfig } from './database/config/typeorm.config.js';
import { AuthModule } from './auth/auth.module.js';
import { AmmunitionModule } from './ammunition/ammunition.module.js';
import { FactoryModule } from './factory/factory.module.js';
import { CaliberModule } from './caliber/caliber.module.js';
import { AmmunitionStockModule } from './ammunition-stock/ammunition-stock.module.js';
import { UserSetupModule } from './user-setup/user-setup.module.js';
import { WeaponModule } from './weapon/weapon.module.js';
import { OpticModule } from './optic/optic.module.js';
import { ShootingPracticeModule } from './shooting-practice/shooting-practice.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forRootAsync(typeOrmAsyncConfig),
    AuthModule,
    AmmunitionModule,
    FactoryModule,
    CaliberModule,
    AmmunitionStockModule,
    UserSetupModule,
    WeaponModule,
    OpticModule,
    ShootingPracticeModule,
    DashboardModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
