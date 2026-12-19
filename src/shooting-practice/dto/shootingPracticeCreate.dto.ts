import { ApiProperty } from '@nestjs/swagger';
import { AmmunitionDto } from '../../ammunition/dto/ammunition.dto.js';
import { UserSetupDto } from '../../user-setup/dto/user-setup.dto.js';

export class ShootingPracticeCreateDto {
  @ApiProperty()
  shootingAt: Date;

  @ApiProperty()
  distance: number;

  @ApiProperty()
  range: string;

  @ApiProperty()
  temperature: number;

  @ApiProperty()
  humidity: number;

  @ApiProperty()
  windSpeed: number;

  @ApiProperty()
  windDirection: string;
  @ApiProperty()
  pressure: number;

  @ApiProperty()
  notes: string;

  @ApiProperty()
  numberOfShots: number;

  @ApiProperty({
    type: AmmunitionDto,
  })
  ammunition: AmmunitionDto;

  @ApiProperty()
  userSetupId: number;

  @ApiProperty()
  elevationCorrection: number;

  @ApiProperty()
  driftCorrection: number;

  @ApiProperty()
  standardDeviation: number;

  @ApiProperty()
  spread: number;

  @ApiProperty()
  minAmmoSpeed: number;

  @ApiProperty()
  maxAmmoSpeed: number;
}
