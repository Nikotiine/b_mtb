import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { WeaponService } from './weapon.service.js';
import { SwaggerDescription } from '../enums/swagger-description.enum.js';
import { WeaponDto } from './dto/WeaponDto.js';

@Controller('weapon')
@ApiTags('weapon')
export class WeaponController {
  constructor(private readonly service: WeaponService) {}

  @Get(SwaggerDescription.FIND_ALL)
  @ApiOperation({
    summary: SwaggerDescription.FIND_ALL_SUMMARY,
    description: 'Retourne la liste de tous les calibres disponible',
  })
  @ApiOkResponse({
    type: [WeaponDto],
  })
  public async findAll(): Promise<WeaponDto[]> {
    return await this.service.findAll();
  }
}
