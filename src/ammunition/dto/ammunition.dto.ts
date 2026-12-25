import { CreateAmmunitionDto } from './create-ammunition.dto.js';
import { ApiProperty } from '@nestjs/swagger';
import { FactoryDto } from '../../factory/dto/factory.dto.js';
import { CaliberDto } from '../../caliber/dto/caliber.dto.js';

export class AmmunitionDto extends CreateAmmunitionDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ type: FactoryDto })
  declare factory: FactoryDto;

  @ApiProperty({ type: CaliberDto })
  declare caliber: CaliberDto;
}
