import { UserSetupCreateDto } from './user-setup-create.dto.js';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ShootingPracticeDto } from '../../shooting-practice/dto/shootingPractice.dto.js';
import { ShootingPracticeTableDto } from '../../shooting-practice/dto/ShootingPracticeTable.dto.js';

export class UserSetupDto extends UserSetupCreateDto {
  @ApiProperty()
  id: number;
  @ApiProperty()
  userSubId: string;
  @ApiPropertyOptional({
    type: [ShootingPracticeTableDto],
  })
  shootingHPractice?: ShootingPracticeTableDto[];
}
