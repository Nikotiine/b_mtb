import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDefined,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class WeaponReferenceDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  id: number;
}

export class WeaponCreateDto {
  @ApiProperty({
    description: 'Nom du model de l arme',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Longeur du canon en pouce',
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(99999999.99)
  barrelLength: number;

  @ApiProperty({
    description: 'Pas de rayure du canon',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  strips: string;

  @ApiProperty({
    type: WeaponReferenceDto,
  })
  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => WeaponReferenceDto)
  caliber: WeaponReferenceDto;

  @ApiProperty({
    type: WeaponReferenceDto,
  })
  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => WeaponReferenceDto)
  factory: WeaponReferenceDto;
}
