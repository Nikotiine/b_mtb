import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString } from 'class-validator';
import { BaseFilter } from '../../utils/base.filter.js';

export class AmmunitionFilter extends BaseFilter {
  @ApiPropertyOptional({ description: 'Id de la marque' })
  @IsOptional()
  @IsNumber()
  factoryId?: number;

  @ApiPropertyOptional({ description: 'Id du calibre' })
  @IsOptional()
  @IsNumber()
  caliberId?: number;

  @ApiPropertyOptional({ description: 'Le nom du moodel de munition' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'identifiant de l utilisateur' })
  @IsOptional()
  @IsString()
  userSubId?: string;
}
