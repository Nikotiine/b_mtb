import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WeaponDto } from '../../weapon/dto/WeaponDto.js';
import { OpticDto } from '../../optic/dto/opticDto.js';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class UserSetupCreateDto {
  @ApiProperty({
    type: WeaponDto,
  })
  weapon: WeaponDto;

  @ApiPropertyOptional({
    type: OpticDto,
  })
  optic?: OpticDto;

  @ApiPropertyOptional({
    description: 'Distance de zerotage en metres',
    default: 50,
    minimum: 1,
    maximum: 2147483647,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  zeroingDistance?: number;
}
