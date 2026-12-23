import { Controller, Get, UseGuards } from '@nestjs/common';
import { AppService } from './app.service.js';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('app')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('version')
  @ApiOkResponse({
    type: String,
  })
  getVersion(): string {
    return this.appService.getVersion();
  }
}
