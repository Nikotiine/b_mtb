import { ApiProperty } from '@nestjs/swagger';
import { AmmunitionDto } from '../../ammunition/dto/ammunition.dto.js';
import { UserSetupDto } from '../../user-setup/dto/user-setup.dto.js';
import { IsInt, IsNumber, Max, Min } from 'class-validator';

export class ShootingPracticeCreateDto {
  @ApiProperty()
  shootingAt: Date;

  @ApiProperty()
  distance: number;

  @ApiProperty()
  range: string;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(-99999999.99)
  @Max(99999999.99)
  temperature: number;

  @ApiProperty()
  @IsInt()
  @Min(-2147483648)
  @Max(2147483647)
  humidity: number;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(-99999999.99)
  @Max(99999999.99)
  windSpeed: number;

  @ApiProperty()
  windDirection: string;
  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(-99999999.99)
  @Max(99999999.99)
  pressure: number;

  @ApiProperty()
  notes: string;

  @ApiProperty()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  numberOfShots: number;

  @ApiProperty({
    type: AmmunitionDto,
  })
  ammunition: AmmunitionDto;

  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(2147483647)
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
