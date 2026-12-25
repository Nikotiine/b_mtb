import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { WeaponService } from './weapon.service.js';
import { SwaggerDescription } from '../enums/swagger-description.enum.js';
import { WeaponDto } from './dto/WeaponDto.js';
import { WeaponCreateDto } from './dto/weapon-create.dto.js';
import { WeaponUpdateDto } from './dto/weapon-update.dto.js';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard.js';
import { AdminGuard } from '../auth/guard/admin.guard.js';
import { DeleteResultDto } from '../utils/delete-result.dto.js';

@Controller('weapon')
@ApiTags('weapon')
export class WeaponController {
  constructor(private readonly service: WeaponService) {}

  @Get(SwaggerDescription.FIND_ALL)
  @ApiOperation({
    summary: SwaggerDescription.FIND_ALL_SUMMARY,
    description: 'Retourne la liste des modeles d armes',
  })
  @ApiOkResponse({ type: [WeaponDto] })
  public async findAll(): Promise<WeaponDto[]> {
    return await this.service.findAll();
  }

  @Post()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  @ApiBearerAuth('JWT-Auth')
  @ApiOperation({ summary: 'Creer un modele d arme' })
  @ApiCreatedResponse({ type: WeaponDto })
  public async create(@Body() dto: WeaponCreateDto): Promise<WeaponDto> {
    return await this.service.create(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  @ApiBearerAuth('JWT-Auth')
  @ApiOperation({ summary: 'Modifier les caracteristiques d une arme' })
  @ApiOkResponse({ type: WeaponDto })
  public async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: WeaponUpdateDto,
  ): Promise<WeaponDto> {
    return await this.service.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth('JWT-Auth')
  @ApiOperation({ summary: 'Supprimer un modele d arme non utilise' })
  @ApiOkResponse({ type: DeleteResultDto })
  public async delete(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<DeleteResultDto> {
    return await this.service.delete(id);
  }
}
