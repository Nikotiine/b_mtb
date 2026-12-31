import { ApiProperty } from '@nestjs/swagger';

export class DashboardRankDto {
  @ApiProperty() id: number;
  @ApiProperty() name: string;
  @ApiProperty() count: number;
}

export class DashboardSessionDto {
  @ApiProperty() id: number;
  @ApiProperty() setupId: number;
  @ApiProperty() name: string;
  @ApiProperty() range: string;
  @ApiProperty() shootingAt: Date;
  @ApiProperty() value: number;
}

export class DashboardCaliberDto {
  @ApiProperty() id: number;
  @ApiProperty() name: string;
  @ApiProperty() quantity: number;
}

export class DashboardStockPackagingDto {
  @ApiProperty() boxQuantity: number;
  @ApiProperty() boxPackaging: number;
  @ApiProperty() quantityOutOfBox: number;
}

export class DashboardStockDetailDto {
  @ApiProperty() name: string;
  @ApiProperty() quantity: number;
  @ApiProperty({ type: [DashboardStockPackagingDto] })
  packagings: DashboardStockPackagingDto[];
}

export class DashboardStockDto extends DashboardCaliberDto {
  @ApiProperty({ type: [DashboardStockDetailDto] })
  details: DashboardStockDetailDto[];
}

export class DashboardMonthDto {
  @ApiProperty() month: string;
  @ApiProperty() sessions: number;
  @ApiProperty({ type: [DashboardCaliberDto] }) calibers: DashboardCaliberDto[];
}

export class DashboardDto {
  @ApiProperty({ type: [DashboardRankDto] }) ammunition: DashboardRankDto[];
  @ApiProperty({ type: [DashboardRankDto] }) setups: DashboardRankDto[];
  @ApiProperty({ type: [DashboardRankDto] }) ranges: DashboardRankDto[];
  @ApiProperty({ type: [DashboardSessionDto] })
  standardDeviations: DashboardSessionDto[];
  @ApiProperty({ type: [DashboardSessionDto] }) spreads: DashboardSessionDto[];
  @ApiProperty({ type: [DashboardMonthDto] }) months: DashboardMonthDto[];
  @ApiProperty({ type: [DashboardStockDto] }) stock: DashboardStockDto[];
}
