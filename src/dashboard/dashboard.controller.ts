import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserDto } from '../auth/dto/user.dto.js';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard.js';
import { DashboardDto } from './dashboard.dto.js';
import { DashboardService } from './dashboard.service.js';

@ApiTags('dashboard')
@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @Get()
  @ApiOperation({ summary: 'Statistiques personnelles du tableau de bord' })
  @ApiQuery({ name: 'period', enum: ['3', '6', '12', 'all'] })
  @ApiQuery({
    name: 'timezone',
    description: 'Fuseau horaire IANA du navigateur',
  })
  @ApiOkResponse({ type: DashboardDto })
  getDashboard(
    @CurrentUser() user: UserDto,
    @Query('period') period: string,
    @Query('timezone') timezone: string,
  ): Promise<DashboardDto> {
    return this.service.getDashboard(user.sub, period, timezone);
  }
}
