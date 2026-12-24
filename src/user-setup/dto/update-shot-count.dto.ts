import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';

export class UpdateShotCountDto {
  @ApiProperty({ description: 'Nouveau nombre total de coups', minimum: 1 })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  totalShots: number;
}

export class ShotCountDto {
  @ApiProperty()
  recordedShots: number;

  @ApiProperty()
  totalShots: number;
}
