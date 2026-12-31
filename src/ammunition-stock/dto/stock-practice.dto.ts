import { ApiProperty } from '@nestjs/swagger';

export class StockPracticeDto {
  @ApiProperty()
  id: number;
  @ApiProperty()
  shootingAt: Date;
  @ApiProperty()
  numberOfShots: number;
  @ApiProperty()
  range: string;
  @ApiProperty()
  setup: string;
  @ApiProperty({ type: Number, nullable: true })
  userSetupId: number | null;
}
