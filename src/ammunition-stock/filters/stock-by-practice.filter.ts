import { BaseFilter } from '../../utils/base.filter.js';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional } from 'class-validator';

export class StockByPracticeFilter extends BaseFilter {
  @ApiPropertyOptional({ description: 'Id de la seance' })
  @IsOptional()
  @IsNumber()
  practiceId?: number;
}
