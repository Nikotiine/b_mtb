import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard.js';
import { SwaggerDescription } from '../enums/swagger-description.enum.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { AmmunitionStockService } from './ammunition-stock.service.js';
import { AmmunitionStockDto } from './dto/ammunition-stock.dto.js';
import { UserDto } from '../auth/dto/user.dto.js';
import { AmmunitionStockCreateDto } from './dto/ammunition-stock-create.dto.js';
import { DeleteResultDto } from '../utils/delete-result.dto.js';
import { StockPracticeDto } from './dto/stock-practice.dto.js';
import {
  ApiPaginatedResponse,
  PaginatedResponseDto,
} from '../decorators/paginated-response.decorator.js';
import { AmmunitionDto } from '../ammunition/dto/ammunition.dto.js';
import { QueryFilter } from '../decorators/query-filter.decorator.js';
import { AmmunitionFilter } from '../ammunition/filters/ammunition.filter.js';
import { StockByPracticeFilter } from './filters/stock-by-practice.filter.js';
import { ReqQueryFilter } from '../decorators/req-query-filter.decorator.js';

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
    console.log(user);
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

  @Get('practices')
  @ApiOperation({ summary: 'Seances ayant utilise le stock' })
  @ApiPaginatedResponse(StockPracticeDto)
  @QueryFilter(StockByPracticeFilter)
  public async practices(
    @ReqQueryFilter() filters: StockByPracticeFilter,
    @CurrentUser() user: UserDto,
  ): Promise<PaginatedResponseDto<StockPracticeDto>> {
    return this.service.findPractices(user.sub, filters);
  }

  @Put(SwaggerDescription.ID)
  @UseGuards(JwtAuthGuard)
  @ApiParam({
    name: SwaggerDescription.ID_PARAM,
  })
  @ApiBody({
    type: AmmunitionStockDto,
  })
  @ApiOperation({
    summary: SwaggerDescription.UPDATE_SUMMARY,
    description: 'Edition d une munition',
  })
  @ApiCreatedResponse({
    type: AmmunitionStockDto,
  })
  public async edit(
    @Param(SwaggerDescription.ID_PARAM) id: number,
    @Body() stock: AmmunitionStockDto,
    @CurrentUser() user: UserDto,
  ): Promise<AmmunitionStockDto> {
    return await this.service.update(id, stock, user.sub);
  }

  @Delete(SwaggerDescription.ID)
  @ApiParam({ name: SwaggerDescription.ID_PARAM, type: Number })
  @ApiOperation({
    summary: 'Suppression définitive',
    description: "Suppression d'une ligne de stock de l'utilisateur",
  })
  @ApiOkResponse({ type: DeleteResultDto })
  public async delete(
    @Param(SwaggerDescription.ID_PARAM, ParseIntPipe) id: number,
    @CurrentUser() user: UserDto,
  ): Promise<DeleteResultDto> {
    return this.service.delete(id, user.sub);
  }
}
