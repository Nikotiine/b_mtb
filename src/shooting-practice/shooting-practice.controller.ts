import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ShootingPracticeService } from './shooting-practice.service.js';
import { AmmunitionStockDto } from '../ammunition-stock/dto/ammunition-stock.dto.js';
import { AmmunitionStockCreateDto } from '../ammunition-stock/dto/ammunition-stock-create.dto.js';
import { SwaggerDescription } from '../enums/swagger-description.enum.js';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserDto } from '../auth/dto/user.dto.js';
import { ShootingPracticeDto } from './dto/shootingPractice.dto.js';
import { ShootingPracticeCreateDto } from './dto/shootingPracticeCreate.dto.js';

@Controller('shooting-practice')
@ApiTags('shooting-practice')
export class ShootingPracticeController {
  constructor(private readonly service: ShootingPracticeService) {}

  @Post('')
  @ApiCreatedResponse({
    type: ShootingPracticeDto,
  })
  @ApiBody({
    type: ShootingPracticeCreateDto,
  })
  @ApiOperation({
    summary: SwaggerDescription.CREATE_SUMMARY,
    description: 'Retourne la seance de tir creer',
  })
  @UseGuards(JwtAuthGuard)
  public async create(
    @Body() stock: ShootingPracticeCreateDto,
    @CurrentUser() user: UserDto,
  ): Promise<ShootingPracticeDto> {
    return this.service.create(stock, user.sub);
  }
}
