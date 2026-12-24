import type { UserDto } from '../auth/dto/user.dto.js';
import { ShootingPracticeController } from './shooting-practice.controller.js';
import type { ShootingPracticeService } from './shooting-practice.service.js';

describe('ShootingPracticeController.delete', () => {
  it('passes the authenticated subject to the service', async () => {
    const deletePractice = vi.fn().mockResolvedValue({ id: 42, deleted: true });
    const controller = new ShootingPracticeController({
      delete: deletePractice,
    } as unknown as ShootingPracticeService);

    await controller.delete(42, { sub: 'owner' } as UserDto);

    expect(deletePractice).toHaveBeenCalledWith(42, 'owner');
  });
});
