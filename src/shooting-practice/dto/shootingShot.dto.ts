import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsInt,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export const MAX_SHOTS_PER_FILE = 1000;
const MAX_SPEED = 99999999.99;

export class ShootingShotDto {
  @ApiProperty({ description: 'Numero du tir' })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  number: number;

  @ApiProperty({ description: 'Vitesse en m/s' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_SPEED)
  speed: number;

  @ApiProperty({ description: 'Ecart a la vitesse moyenne en m/s' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(-MAX_SPEED)
  @Max(MAX_SPEED)
  deviation: number;

  @ApiProperty({ description: 'Heure du tir' })
  @IsString()
  @MaxLength(20)
  time: string;

  @ApiProperty({ description: 'Ame nettoyee' })
  @IsString()
  @MaxLength(50)
  cleanBore: string;

  @ApiProperty({ description: 'Ame froide' })
  @IsString()
  @MaxLength(50)
  coldBore: string;

  @ApiProperty({ description: 'Notes de tir' })
  @IsString()
  @MaxLength(500)
  note: string;
}

export class ShootingShotsImportDto {
  @ApiProperty({ description: 'Version de la seance' })
  @IsInt()
  @Min(1)
  version: number;

  @ApiProperty({ description: 'Vitesse moyenne en m/s' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_SPEED)
  averageSpeed: number;

  @ApiProperty({ description: 'Ecart type' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_SPEED)
  standardDeviation: number;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_SPEED)
  spread: number;

  @ApiProperty({ description: 'Vitesse mini' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_SPEED)
  minAmmoSpeed: number;

  @ApiProperty({ description: 'Vitesse maxi' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_SPEED)
  maxAmmoSpeed: number;

  @ApiProperty({ type: [ShootingShotDto] })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(MAX_SHOTS_PER_FILE)
  @ArrayUnique((shot: ShootingShotDto) => shot?.number)
  @ValidateNested({ each: true })
  @Type(() => ShootingShotDto)
  shots: ShootingShotDto[];
}
