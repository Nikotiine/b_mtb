import { Controller, Get } from '@nestjs/common';
import { CaliberService } from './caliber.service.js';
import { SwaggerDescription } from '../enums/swagger-description.enum.js';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CaliberDto } from './dto/caliber.dto.js';

@Controller('caliber')
@ApiTags('Caliber')
export class CaliberController {
  constructor(private readonly caliberService: CaliberService) {}

  @Get(SwaggerDescription.FIND_ALL)
  @ApiOperation({
    summary: SwaggerDescription.FIND_ALL_SUMMARY,
    description: 'Retourne la liste de tous les calibres disponible',
  })
  @ApiOkResponse({
    type: [CaliberDto],
  })
  public async findAll(): Promise<CaliberDto[]> {
    return await this.caliberService.findAll();
  }
}
