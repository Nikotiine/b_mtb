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
}
