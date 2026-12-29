import { UserSetupCreateDto } from './user-setup-create.dto.js';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ShootingPracticeDto } from '../../shooting-practice/dto/shootingPractice.dto.js';
import { ShootingPracticeTableDto } from '../../shooting-practice/dto/ShootingPracticeTable.dto.js';

export class UserSetupDto extends UserSetupCreateDto {
  @ApiProperty({ description: 'Distance de zerotage en metres', minimum: 1 })
  declare zeroingDistance: number;

  @ApiProperty()
  id: number;
  @ApiProperty()
  userSubId: string;
  @ApiProperty({ description: 'Nombre de coups des séances du setup' })
  recordedShots: number;
  @ApiProperty({ description: 'Nombre total de coups pour le setup' })
  totalShots: number;
  @ApiPropertyOptional({
    type: [ShootingPracticeTableDto],
  })
  shootingHPractice?: ShootingPracticeTableDto[];
}
