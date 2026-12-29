import { ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsObject,
  IsString,
  ValidateNested,
} from 'class-validator';
import {
  CreateOpticDto,
  IfProvided,
  OpticReferenceDto,
  trimString,
} from './create-optic.dto.js';

/**
 * Modification partielle d'une optique : chaque champ fourni est validé comme
 * à la création et ne peut pas être vide ni `null`.
 */
export class UpdateOpticDto extends OmitType(CreateOpticDto, [
  'name',
  'factory',
] as const) {
  @ApiPropertyOptional({ description: 'Nom du modele d optique' })
  @Transform(trimString)
  @IfProvided()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @ApiPropertyOptional({ type: OpticReferenceDto, description: 'Fabricant' })
  @IfProvided()
  @IsObject()
  @ValidateNested()
  @Type(() => OpticReferenceDto)
  factory?: OpticReferenceDto;
}
