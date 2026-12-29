import {
  Body,
  Controller,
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
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { UserSetupService } from './user-setup.service.js';
import { SwaggerDescription } from '../enums/swagger-description.enum.js';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserDto } from '../auth/dto/user.dto.js';
import { UserSetupDto } from './dto/user-setup.dto.js';
import { UserSetupCreateDto } from './dto/user-setup-create.dto.js';
import {
  ShotCountDto,
  UpdateShotCountDto,
} from './dto/update-shot-count.dto.js';
import { UpdateZeroingDistanceDto } from './dto/update-zeroing-distance.dto.js';

@Controller('user-setup')
@ApiTags('user-setup')
export class UserSetupController {
  constructor(private readonly service: UserSetupService) {}

  @Get(SwaggerDescription.FIND_ALL)
  @ApiOperation({
    summary: SwaggerDescription.FIND_ALL_SUMMARY,
    description:
      "Retourne la liste de tous les stocks de munition disponible pour l'utilisateur",
  })
  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({
    type: [UserSetupDto],
  })
  public async findAll(@CurrentUser() user: UserDto): Promise<UserSetupDto[]> {
    return await this.service.findAll(user.sub);
  }

  @Post('')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({
    summary: SwaggerDescription.CREATE_SUMMARY,
    description: 'Creation d une nouvelle configuration utilisateur',
  })
  @ApiCreatedResponse({
    type: UserSetupDto,
  })
  @ApiBody({
    type: UserSetupCreateDto,
  })
  public async create(
    @Body() setup: UserSetupCreateDto,
    @CurrentUser() user: UserDto,
  ): Promise<UserSetupDto> {
    return await this.service.create(user.sub, setup);
  }

  @Patch(':id/shot-count')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({ summary: 'Modifier le compteur de coups du setup' })
  @ApiOkResponse({ type: ShotCountDto })
  @ApiBody({ type: UpdateShotCountDto })
  public async updateShotCount(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateShotCountDto,
    @CurrentUser() user: UserDto,
  ): Promise<ShotCountDto> {
    return this.service.updateShotCount(id, user.sub, input.totalShots);
  }

  @Patch(':id/zeroing-distance')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({ summary: 'Modifier la distance de zerotage du setup' })
  @ApiOkResponse({ type: UpdateZeroingDistanceDto })
  @ApiBody({ type: UpdateZeroingDistanceDto })
  public async updateZeroingDistance(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateZeroingDistanceDto,
    @CurrentUser() user: UserDto,
  ): Promise<UpdateZeroingDistanceDto> {
    return this.service.updateZeroingDistance(
      id,
      user.sub,
      input.zeroingDistance,
    );
  }

  @Get(SwaggerDescription.FIND_BY_ID)
  @ApiOkResponse({
    type: UserSetupDto,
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
    @Param(SwaggerDescription.ID_PARAM, ParseIntPipe) id: number,
    @CurrentUser() user: UserDto,
  ): Promise<UserSetupDto> {
    return await this.service.findById(id, user.sub);
  }
}
