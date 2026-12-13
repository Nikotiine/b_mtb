import { ShootingPracticeCreateDto } from './shootingPracticeCreate.dto.js';
import { ApiProperty } from '@nestjs/swagger';
import { UserSetupLightDto } from '../../user-setup/dto/user-setup-light.dto.js';

export class ShootingPracticeDto extends ShootingPracticeCreateDto {
  @ApiProperty()
  id: number;
  @ApiProperty({
    type: UserSetupLightDto,
  })
  setup: UserSetupLightDto;
}
