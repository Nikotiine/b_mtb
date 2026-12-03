import { Test, TestingModule } from '@nestjs/testing';
import { AmmunitionStockController } from './ammunition-stock.controller.js';

describe('AmmunitionStockController', () => {
  let controller: AmmunitionStockController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AmmunitionStockController],
    }).compile();

    controller = module.get<AmmunitionStockController>(
      AmmunitionStockController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
