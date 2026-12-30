import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  ParseBoolPipe,
  Post,
  Put,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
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
import { UserSetupDto } from '../user-setup/dto/user-setup.dto.js';
import { ShootingPracticeTableDto } from './dto/ShootingPracticeTable.dto.js';
import { DeleteResultDto } from '../utils/delete-result.dto.js';
import {
  ShootingShotDto,
  ShootingShotsImportDto,
} from './dto/shootingShot.dto.js';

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
  @UsePipes(new ValidationPipe({ transform: true }))
  public async create(
    @Body() stock: ShootingPracticeCreateDto,
    @CurrentUser() user: UserDto,
  ): Promise<ShootingPracticeDto> {
    return this.service.create(stock, user.sub);
  }

  @Get(SwaggerDescription.FIND_BY_ID)
  @ApiOkResponse({
    type: ShootingPracticeDto,
  })
  @ApiOperation({
    summary: SwaggerDescription.FIND_BY_ID_SUMMARY,
    description: 'Retourne le detail de l optique',
  })
  @UseGuards(JwtAuthGuard)
  @ApiParam({
    name: SwaggerDescription.ID_PARAM,
  })
  public async findById(
    @Param(SwaggerDescription.ID_PARAM) id: number,
  ): Promise<ShootingPracticeDto> {
    return await this.service.findById(id);
  }

  @Put(SwaggerDescription.ID)
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiParam({
    name: SwaggerDescription.ID_PARAM,
  })
  @ApiBody({
    type: ShootingPracticeTableDto,
  })
  @ApiOperation({
    summary: SwaggerDescription.UPDATE_SUMMARY,
    description: 'Edition d une munition',
  })
  @ApiCreatedResponse({
    type: ShootingPracticeTableDto,
  })
  public async edit(
    @Param(SwaggerDescription.ID_PARAM, ParseIntPipe) id: number,
    @Body() practiceTableDto: ShootingPracticeTableDto,
    @CurrentUser() user: UserDto,
  ): Promise<ShootingPracticeTableDto> {
    return await this.service.update(id, practiceTableDto, user.sub);
  }

  @Get(`${SwaggerDescription.ID}/shots`)
  @UseGuards(JwtAuthGuard)
  @ApiParam({ name: SwaggerDescription.ID_PARAM })
  @ApiOperation({ summary: 'Liste les tirs chronographies de la seance' })
  @ApiOkResponse({ type: ShootingShotDto, isArray: true })
  public async findShots(
    @Param(SwaggerDescription.ID_PARAM, ParseIntPipe) id: number,
    @CurrentUser() user: UserDto,
  ): Promise<ShootingShotDto[]> {
    return this.service.findShots(id, user.sub);
  }

  @Put(`${SwaggerDescription.ID}/shots`)
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiParam({
    name: SwaggerDescription.ID_PARAM,
  })
  @ApiBody({
    type: ShootingShotsImportDto,
  })
  @ApiOperation({
    summary: SwaggerDescription.UPDATE_SUMMARY,
    description: 'Remplace les tirs chronographies d une seance',
  })
  @ApiOkResponse({
    type: ShootingPracticeTableDto,
  })
  public async replaceShots(
    @Param(SwaggerDescription.ID_PARAM, ParseIntPipe) id: number,
    @Body() importDto: ShootingShotsImportDto,
    @CurrentUser() user: UserDto,
  ): Promise<ShootingPracticeTableDto> {
    return await this.service.replaceShots(id, importDto, user.sub);
  }

  @Delete(SwaggerDescription.ID)
  @UseGuards(JwtAuthGuard)
  @ApiParam({
    name: SwaggerDescription.ID_PARAM,
  })
  @ApiOperation({
    summary: SwaggerDescription.DELETE_SUMMARY,
    description: 'Suppression d une seance',
  })
  @ApiOkResponse({
    type: DeleteResultDto,
  })
  @ApiQuery({ name: 'restore', type: Boolean, required: false })
  public async delete(
    @Param(SwaggerDescription.ID_PARAM) id: number,
    @CurrentUser() user: UserDto,
    @Query('restore', new ParseBoolPipe({ optional: true })) restore?: boolean,
  ): Promise<DeleteResultDto> {
    return await this.service.delete(id, user.sub, restore);
  }
}
