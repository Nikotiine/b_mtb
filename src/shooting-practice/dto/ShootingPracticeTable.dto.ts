import { ApiProperty } from '@nestjs/swagger';

export class ShootingPracticeTableDto {
  @ApiProperty()
  range: string;

  @ApiProperty()
  numberOfShots: number;

  @ApiProperty()
  distance: number;

  @ApiProperty()
  ammunition: string;

  @ApiProperty()
  pressure: number;

  @ApiProperty()
  id: number;

  @ApiProperty()
  temperature: number;

  @ApiProperty()
  humidity: number;

  @ApiProperty()
  windSpeed: number;

  @ApiProperty()
  windDirection: string;

  @ApiProperty()
  notes: string;

  @ApiProperty()
  shootingAt: Date;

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
