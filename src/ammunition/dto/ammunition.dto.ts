import { CreateAmmunitionDto } from './create-ammunition.dto.js';
import { ApiProperty } from '@nestjs/swagger';

export class AmmunitionDto extends CreateAmmunitionDto {
  @ApiProperty()
  id: number;
}
