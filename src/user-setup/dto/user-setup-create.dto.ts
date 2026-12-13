import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WeaponDto } from '../../weapon/dto/WeaponDto.js';
import { OpticDto } from '../../optic/dto/opticDto.js';

export class UserSetupCreateDto {
  @ApiProperty({
    type: WeaponDto,
  })
  weapon: WeaponDto;

  @ApiPropertyOptional({
    type: OpticDto,
  })
  optic?: OpticDto;
}
