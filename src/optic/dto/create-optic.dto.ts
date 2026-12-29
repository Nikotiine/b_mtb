import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDefined,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsString,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export const OPTIC_UNITS = ['MOA', 'MRAD'];
export const OPTIC_FOCAL_PLANS = ['SFP', 'FFP'];

export const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** Valide le champ seulement s'il est fourni : `null` reste refusé. */
export const IfProvided = () =>
  ValidateIf((_object, value: unknown) => value !== undefined);

export class OpticReferenceDto {
  @ApiProperty({ description: 'Identifiant du fabricant' })
  @IsInt()
  @Min(1)
  id: number;
}

export class CreateOpticDto {
  @ApiProperty({ description: 'Nom du modele d optique' })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ type: OpticReferenceDto, description: 'Fabricant' })
  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => OpticReferenceDto)
  factory: OpticReferenceDto;

  @ApiPropertyOptional({ description: 'Zoom mini', default: 0 })
  @IfProvided()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  minZoom?: number;

  @ApiPropertyOptional({ description: 'Zoom maxi', default: 0 })
  @IfProvided()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  maxZoom?: number;

  @ApiPropertyOptional({ description: 'Diametre du corps', default: 0 })
  @IfProvided()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  bodyDiameter?: number;

  @ApiPropertyOptional({ description: 'Diametre de la lentille', default: 0 })
  @IfProvided()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  lensDiameter?: number;

  @ApiPropertyOptional({ description: 'Elevation max', default: 0 })
  @IfProvided()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  maxElevation?: number;

  @ApiPropertyOptional({ description: 'Derive max', default: 0 })
  @IfProvided()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  maxDrift?: number;

  @ApiPropertyOptional({
    description: 'Unite des tourelles',
    enum: OPTIC_UNITS,
    default: 'MOA',
  })
  @IfProvided()
  @IsIn(OPTIC_UNITS)
  opticUnit?: string;

  @ApiPropertyOptional({
    description: 'Plan focal',
    enum: OPTIC_FOCAL_PLANS,
    default: 'SFP',
  })
  @IfProvided()
  @IsIn(OPTIC_FOCAL_PLANS)
  focalPlan?: string;

  @ApiPropertyOptional({ description: 'Valeur d un clic', default: '1/4' })
  @Transform(trimString)
  @IfProvided()
  @IsString()
  @IsNotEmpty()
  clickValue?: string;
}
