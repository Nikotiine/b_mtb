import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SwaggerDescription } from '../enums/swagger-description.enum.js';
import { OpticService } from './optic.service.js';
import { OpticDto } from './dto/opticDto.js';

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
}
