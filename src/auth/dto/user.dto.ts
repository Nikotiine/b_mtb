import { ApiProperty } from '@nestjs/swagger';

export class UserDto {
  @ApiProperty()
  name: string;
  @ApiProperty()
  sub: string;
  @ApiProperty()
  sid: string;
  @ApiProperty()
  preferred_username: string;
  @ApiProperty()
  given_name: string;
  @ApiProperty()
  family_name: string;
  @ApiProperty()
  email: string;

  realm_access?: {
    roles?: string[];
  };
}
