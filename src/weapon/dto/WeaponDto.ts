import { ApiProperty } from '@nestjs/swagger';
import { CaliberDto } from '../../caliber/dto/caliber.dto.js';
import { FactoryDto } from '../../factory/dto/factory.dto.js';

export class WeaponDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  barrelLength: number;

  @ApiProperty()
  strips: string;

  @ApiProperty({ type: CaliberDto })
  caliber: CaliberDto;

  @ApiProperty({ type: FactoryDto })
  factory: FactoryDto;
}
