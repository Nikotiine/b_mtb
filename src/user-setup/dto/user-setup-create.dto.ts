import { ApiProperty } from '@nestjs/swagger';
import { WeaponDto } from '../../weapon/dto/WeaponDto.js';

export class UserSetupCreateDto {
  @ApiProperty({
    type: WeaponDto,
  })
  weapon: WeaponDto;
}
