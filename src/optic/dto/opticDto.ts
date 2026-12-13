import { OpticCreateDto } from './opticCreate.dto.js';
import { ApiProperty, ApiTags } from '@nestjs/swagger';

export class OpticDto extends OpticCreateDto {
  @ApiProperty()
  id: number;
}
