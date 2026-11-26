import { ApiProperty } from '@nestjs/swagger';

export class FactoryDto {
  @ApiProperty()
  id: number;
  @ApiProperty()
  name: string;
}