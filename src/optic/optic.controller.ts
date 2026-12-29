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
import { SwaggerDescription } from '../enums/swagger-description.enum.js';
import { OpticService } from './optic.service.js';
import { OpticDto } from './dto/opticDto.js';
import { CreateOpticDto } from './dto/create-optic.dto.js';
import { UpdateOpticDto } from './dto/update-optic.dto.js';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard.js';
import { AdminGuard } from '../auth/guard/admin.guard.js';
import { DeleteResultDto } from '../utils/delete-result.dto.js';

@Controller('optic')
@ApiTags('optic')
export class OpticController {
  constructor(private readonly service: OpticService) {}

  @Get(SwaggerDescription.FIND_ALL)
  @ApiOperation({
    summary: SwaggerDescription.FIND_ALL_SUMMARY,
    description: 'Retourne la liste de tous les calibres disponible',
  })
  @ApiOkResponse({
    type: [OpticDto],
  })
  public async findAll(): Promise<OpticDto[]> {
    return await this.service.findAll();
  }

  @Post('')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  @ApiBearerAuth('JWT-Auth')
  @ApiOperation({ summary: 'Creer une optique' })
  @ApiCreatedResponse({ type: OpticDto })
  public async create(@Body() dto: CreateOpticDto): Promise<OpticDto> {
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
  @ApiOperation({ summary: 'Modifier une optique' })
  @ApiOkResponse({ type: OpticDto })
  public async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOpticDto,
  ): Promise<OpticDto> {
    return await this.service.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth('JWT-Auth')
  @ApiOperation({ summary: 'Supprimer une optique non utilisee' })
  @ApiOkResponse({ type: DeleteResultDto })
  public async delete(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<DeleteResultDto> {
    return await this.service.delete(id);
  }
}
