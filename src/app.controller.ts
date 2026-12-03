import { Controller, Get, UseGuards } from '@nestjs/common';
import { AppService } from './app.service.js';
import { ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from './auth/guard/jwt-auth.guard.js';
import { CurrentUser } from './auth/decorators/current-user.decorator.js';

@ApiTags('app')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('niko')
  @UseGuards(JwtAuthGuard)
  getHello(@CurrentUser() user: any): string {
    console.log(user);
    return this.appService.getHello();
  }
}
