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
  ApiBody,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AmmunitionService } from './ammunition.service.js';
import { SwaggerDescription } from '../enums/swagger-description.enum.js';
import { AmmunitionDto } from './dto/ammunition.dto.js';
import { CreateAmmunitionDto } from './dto/create-ammunition.dto.js';
import {
  ApiPaginatedResponse,
  PaginatedResponseDto,
} from '../decorators/paginated-response.decorator.js';
import { QueryFilter } from '../decorators/query-filter.decorator.js';
import { AmmunitionFilter } from './filters/ammunition.filter.js';
import { ReqQueryFilter } from '../decorators/req-query-filter.decorator.js';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard.js';
import { AdminGuard } from '../auth/guard/admin.guard.js';
import { UpdateAmmunitionDto } from './dto/update-ammunition.dto.js';
import { DeleteResultDto } from '../utils/delete-result.dto.js';

@Controller('ammunition')
@ApiTags('Ammunition')
export class AmmunitionController {
  constructor(private readonly ammunitionService: AmmunitionService) {}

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
  @ApiOperation({
    summary: SwaggerDescription.CREATE_SUMMARY,
    description: 'Creation d une nouvelle munition',
  })
  @ApiCreatedResponse({
    type: AmmunitionDto,
  })
  @ApiBody({
    type: CreateAmmunitionDto,
  })
  public async create(
    @Body() ammunition: CreateAmmunitionDto,
  ): Promise<AmmunitionDto> {
    return await this.ammunitionService.create(ammunition);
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
  @ApiOperation({ summary: 'Modifier une munition' })
  @ApiOkResponse({ type: AmmunitionDto })
  public async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() ammunition: UpdateAmmunitionDto,
  ): Promise<AmmunitionDto> {
    return await this.ammunitionService.update(id, ammunition);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth('JWT-Auth')
  @ApiOperation({ summary: 'Supprimer une munition non utilisee' })
  @ApiOkResponse({ type: DeleteResultDto })
  public async delete(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<DeleteResultDto> {
    return await this.ammunitionService.delete(id);
  }

  @Get(SwaggerDescription.FIND_ALL)
  @ApiOperation({
    summary: SwaggerDescription.FIND_ALL_SUMMARY,
    description: 'Retourne la liste de tous les calibres disponible',
  })
  @ApiPaginatedResponse(AmmunitionDto)
  @QueryFilter(AmmunitionFilter)
  @ApiPaginatedResponse(AmmunitionDto)
  public async findAll(
    @ReqQueryFilter() filters: AmmunitionFilter,
  ): Promise<PaginatedResponseDto<AmmunitionDto>> {
    return await this.ammunitionService.findAll(filters);
  }
}
