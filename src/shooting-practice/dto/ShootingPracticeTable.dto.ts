import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsInt,
  IsNumber,
  IsString,
  Max,
  Min,
  IsOptional,
} from 'class-validator';

export class ShootingPracticeTableDto {
  @ApiProperty()
  @IsString()
  range: string;

  @ApiProperty()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  numberOfShots: number;

  @ApiPropertyOptional({
    description: 'Nombre de tirs chronographies',
    readOnly: true,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  shotCount?: number;

  @ApiProperty()
  @IsInt()
  @Min(-2147483648)
  @Max(2147483647)
  distance: number;

  @ApiProperty({
    description: 'Distance de zerotage en metres',
    readOnly: true,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  zeroingDistance: number;

  @ApiProperty()
  @IsString()
  ammunition: string;

  @ApiPropertyOptional({ description: 'Marque de la munition', readOnly: true })
  @IsOptional()
  @IsString()
  ammunitionFactory?: string;

  @ApiPropertyOptional({ description: 'Nom de la munition', readOnly: true })
  @IsOptional()
  @IsString()
  ammunitionName?: string;

  @ApiPropertyOptional({
    description: 'Poids de l ogive en grains',
    readOnly: true,
  })
  @IsOptional()
  @IsInt()
  ammunitionWeight?: number;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(-99999999.99)
  @Max(99999999.99)
  pressure: number;

  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  id: number;

  @ApiProperty()
  @IsInt()
  @Min(1)
  version: number;

  @ApiPropertyOptional({ nullable: true, type: Number })
  @IsOptional()
  @IsInt()
  stockId?: number | null;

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
  @IsString()
  windDirection: string;

  @ApiProperty()
  @IsString()
  notes: string;

  @ApiProperty()
  @IsDateString()
  shootingAt: Date;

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

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999.99)
  averageSpeed: number;
}
