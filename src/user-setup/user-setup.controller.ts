import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import {
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { UserSetupService } from './user-setup.service.js';
import { SwaggerDescription } from '../enums/swagger-description.enum.js';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard.js';
import { AmmunitionStockDto } from '../ammunition-stock/dto/ammunition-stock.dto.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserDto } from '../auth/dto/user.dto.js';
import { UserSetupDto } from './dto/user-setup.dto.js';
import { AmmunitionDto } from '../ammunition/dto/ammunition.dto.js';
import { CreateAmmunitionDto } from '../ammunition/dto/create-ammunition.dto.js';
import { UserSetupCreateDto } from './dto/user-setup-create.dto.js';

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
}
