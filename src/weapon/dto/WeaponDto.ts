import { WeaponCreateDto } from './weapon-create.dto.js';
import { ApiProperty } from '@nestjs/swagger';

export class WeaponDto extends WeaponCreateDto {
  @ApiProperty()
  id: number;
}
