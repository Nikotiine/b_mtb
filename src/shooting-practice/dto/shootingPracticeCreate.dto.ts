import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AmmunitionDto } from '../../ammunition/dto/ammunition.dto.js';
import { UserSetupDto } from '../../user-setup/dto/user-setup.dto.js';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { MAX_SHOTS_PER_FILE, ShootingShotDto } from './shootingShot.dto.js';

export class ShootingPracticeCreateDto {
  @ApiProperty()
  shootingAt: Date;

  @ApiProperty()
  distance: number;

  @ApiProperty({
    description: 'Distance de zerotage en metres',
    minimum: 1,
    maximum: 2147483647,
  })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  zeroingDistance: number;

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
  @Min(1)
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

  @ApiPropertyOptional({
    description: 'Stock utilise pour la seance',
    nullable: true,
    type: Number,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  stockId?: number | null;

  @ApiPropertyOptional({ description: 'Boites ouvertes pour la seance' })
  @IsOptional()
  @IsInt()
  @Min(0)
  stockBoxes?: number;

  @ApiPropertyOptional({ description: 'Munitions utilisees hors boite' })
  @IsOptional()
  @IsInt()
  @Min(0)
  stockLoose?: number;

  @ApiProperty()
  @IsInt()
  @Min(-2147483648)
  @Max(2147483647)
  elevationCorrection: number;

  @ApiProperty()
  @IsInt()
  @Min(-2147483648)
  @Max(2147483647)
  driftCorrection: number;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999.99)
  standardDeviation: number;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999.99)
  spread: number;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999.99)
  minAmmoSpeed: number;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999.99)
  maxAmmoSpeed: number;

  @ApiPropertyOptional({ description: 'Vitesse moyenne en m/s' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999.99)
  averageSpeed?: number;

  @ApiPropertyOptional({
    description: 'Tirs importes du chronographe',
    type: [ShootingShotDto],
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_SHOTS_PER_FILE)
  @ArrayUnique((shot: ShootingShotDto) => shot?.number)
  @ValidateNested({ each: true })
  @Type(() => ShootingShotDto)
  shots?: ShootingShotDto[];
}
