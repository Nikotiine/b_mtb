import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import {
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AmmunitionService } from './ammunition.service.js';
import { SwaggerDescription } from '../enums/swagger-description.enum.js';
import { AmmunitionDto } from './dto/ammunition.dto.js';
import { CreateAmmunitionDto } from './dto/create-ammunition.dto.js';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard.js';
import {
  ApiPaginatedResponse,
  PaginatedResponseDto,
} from '../decorators/paginated-response.decorator.js';
import { QueryFilter } from '../decorators/query-filter.decorator.js';
import { AmmunitionFilter } from './filters/ammunition.filter.js';
import { ReqQueryFilter } from '../decorators/req-query-filter.decorator.js';

@Controller('ammunition')
@ApiTags('Ammunition')
export class AmmunitionController {
  constructor(private readonly ammunitionService: AmmunitionService) {}

  @Post('')
  //@UseGuards(JwtAuthGuard)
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
