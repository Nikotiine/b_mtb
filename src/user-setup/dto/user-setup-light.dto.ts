import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UserSetupLightDto {
  @ApiProperty()
  weaponName: string;
  @ApiProperty()
  weaponFactoryName: string;
  @ApiPropertyOptional()
  opticName: string;
  @ApiPropertyOptional()
  opticFactoryName: string;
}
