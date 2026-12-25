import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDefined,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class AmmunitionReferenceDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  id: number;
}

export class CreateAmmunitionDto {
  @ApiProperty()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0.1)
  @Max(9999999999.9)
  initialSpeed: number;

  @ApiProperty({ type: AmmunitionReferenceDto })
  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => AmmunitionReferenceDto)
  caliber: AmmunitionReferenceDto;

  @ApiProperty({ type: AmmunitionReferenceDto })
  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => AmmunitionReferenceDto)
  factory: AmmunitionReferenceDto;

  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  weight: number;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(9999999.999)
  ballisticCoefficient: number;
}
