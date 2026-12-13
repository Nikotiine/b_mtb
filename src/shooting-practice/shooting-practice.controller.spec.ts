import { Test, TestingModule } from '@nestjs/testing';
import { ShootingPracticeController } from './shooting-practice.controller.js';

describe('ShootingPracticeController', () => {
  let controller: ShootingPracticeController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ShootingPracticeController],
    }).compile();

    controller = module.get<ShootingPracticeController>(ShootingPracticeController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
