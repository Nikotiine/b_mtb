import { ApiProperty } from '@nestjs/swagger';
import { CaliberDto } from '../../caliber/dto/caliber.dto.js';
import { FactoryDto } from '../../factory/dto/factory.dto.js';

export class CreateAmmunitionDto {
  @ApiProperty()
  name: string;
  @ApiProperty()
  description: string;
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
}
