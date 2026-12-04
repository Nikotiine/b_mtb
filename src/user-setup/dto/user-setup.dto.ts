import { UserSetupCreateDto } from './user-setup-create.dto.js';
import { ApiProperty } from '@nestjs/swagger';

export class UserSetupDto extends UserSetupCreateDto {
  @ApiProperty()
  id: number;
  @ApiProperty()
  userSubId: string;
}
