import { Test, TestingModule } from '@nestjs/testing';
import { ShootingPracticeService } from './shooting-practice.service.js';

describe('ShootingPracticeService', () => {
  let service: ShootingPracticeService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ShootingPracticeService],
    }).compile();

    service = module.get<ShootingPracticeService>(ShootingPracticeService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
