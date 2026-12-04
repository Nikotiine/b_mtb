import { Module } from '@nestjs/common';
import { UserSetupController } from './user-setup.controller.js';
import { UserSetupService } from './user-setup.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserSetup } from '../database/entity/user-setup.entity.js';

@Module({
  controllers: [UserSetupController],
  providers: [UserSetupService],
  imports: [TypeOrmModule.forFeature([UserSetup])],
})
export class UserSetupModule {}
