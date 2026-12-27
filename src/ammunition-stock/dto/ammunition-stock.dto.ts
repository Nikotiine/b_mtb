import { AmmunitionStockCreateDto } from './ammunition-stock-create.dto.js';
import { ApiProperty } from '@nestjs/swagger';

export class AmmunitionStockDto extends AmmunitionStockCreateDto {
  @ApiProperty({})
  id: number;
  @ApiProperty({})
  userSubId: string;
  @ApiProperty()
  version: number;
}
