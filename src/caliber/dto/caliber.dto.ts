import { ApiProperty } from '@nestjs/swagger';

export class CaliberDto {
  @ApiProperty()
  id: number;
  @ApiProperty()
  name: string;
  @ApiProperty()
  reference: string;
}
