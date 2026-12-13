import { ApiProperty } from '@nestjs/swagger';
import { FactoryDto } from '../../factory/dto/factory.dto.js';

export class OpticCreateDto {
  @ApiProperty()
  name: string;
  @ApiProperty({
    type: FactoryDto,
  })
  factory: FactoryDto;
  @ApiProperty()
  minZoom: number;
  @ApiProperty()
  maxZoom: number;
  @ApiProperty()
  bodyDiameter: number;
  @ApiProperty()
  lensDiameter: number;
  @ApiProperty()
  maxElevation: number;

  @ApiProperty()
  maxDrift: number;

  @ApiProperty()
  opticUnit: string;

  @ApiProperty()
  focalPlan: string;

  @ApiProperty()
  clickValue: string;
}
