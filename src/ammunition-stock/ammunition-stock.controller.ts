import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard.js';
import { SwaggerDescription } from '../enums/swagger-description.enum.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { AmmunitionStockService } from './ammunition-stock.service.js';
import { AmmunitionStockDto } from './dto/ammunition-stock.dto.js';
import { UserDto } from '../auth/dto/user.dto.js';
import { AmmunitionStockCreateDto } from './dto/ammunition-stock-create.dto.js';

@Controller('ammunition-stock')
@ApiTags('ammunition-stock')
@UseGuards(JwtAuthGuard)
export class AmmunitionStockController {
  constructor(private readonly service: AmmunitionStockService) {}

  @Get(SwaggerDescription.FIND_ALL)
  @ApiOperation({
    summary: SwaggerDescription.FIND_ALL_SUMMARY,
    description:
      "Retourne la liste de tous les stocks de munition disponible pour l'utilisateur",
  })
  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({
    type: [AmmunitionStockDto],
  })
  public async findAll(
    @CurrentUser() user: UserDto,
  ): Promise<AmmunitionStockDto[]> {
    return await this.service.findAll(user.sub);
  }

  @Post('')
  @ApiOkResponse({
    type: AmmunitionStockDto,
  })
  @ApiBody({
    type: AmmunitionStockCreateDto,
  })
  @ApiOperation({
    summary: SwaggerDescription.CREATE_SUMMARY,
    description: 'Retourne la liste de tous les calibres disponible',
  })
  @UseGuards(JwtAuthGuard)
  public async create(
    @Body() stock: AmmunitionStockCreateDto,
    @CurrentUser() user: UserDto,
  ): Promise<AmmunitionStockDto> {
    return this.service.create(stock, user.sub);
  }
}
