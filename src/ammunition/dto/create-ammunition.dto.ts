import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CaliberDto } from '../../caliber/dto/caliber.dto.js';
import { FactoryDto } from '../../factory/dto/factory.dto.js';

export class CreateAmmunitionDto {
  @ApiProperty()
  name: string;
  @ApiPropertyOptional()
  description?: string;
  @ApiProperty()
  initialSpeed: number;
  @ApiProperty({
    type: CaliberDto,
  })
  caliber: CaliberDto;

  @ApiProperty({
    type: FactoryDto,
  })
  factory: FactoryDto;

  @ApiProperty()
  weight: number;
  @ApiProperty()
  ballisticCoefficient: number;
}
