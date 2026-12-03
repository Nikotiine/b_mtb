import { ApiProperty } from '@nestjs/swagger';
import { AmmunitionDto } from '../../ammunition/dto/ammunition.dto.js';

export class AmmunitionStockCreateDto {
  @ApiProperty({
    type: AmmunitionDto,
  })
  ammunition: AmmunitionDto;
  @ApiProperty({})
  boxQuantity: number;
  @ApiProperty({})
  boxPackaging: number;
  @ApiProperty({})
  quantityOutOfBox: number;
}
