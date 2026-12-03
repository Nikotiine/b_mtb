import { Test, TestingModule } from '@nestjs/testing';
import { AmmunitionStockService } from './ammunition-stock.service.js';

describe('AmmunitionStockService', () => {
  let service: AmmunitionStockService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AmmunitionStockService],
    }).compile();

    service = module.get<AmmunitionStockService>(AmmunitionStockService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
