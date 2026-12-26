import type { UserDto } from '../auth/dto/user.dto.js';
import { ShootingPracticeController } from './shooting-practice.controller.js';
import type { ShootingPracticeService } from './shooting-practice.service.js';
import type { ShootingPracticeTableDto } from './dto/ShootingPracticeTable.dto.js';

describe('ShootingPracticeController.edit', () => {
  it('passes the authenticated subject and route id to the service', async () => {
    const update = vi.fn().mockResolvedValue({});
    const controller = new ShootingPracticeController({
      update,
    } as unknown as ShootingPracticeService);
    const body = { id: 42 } as ShootingPracticeTableDto;
    await controller.edit(42, body, { sub: 'owner' } as UserDto);
    expect(update).toHaveBeenCalledWith(42, body, 'owner');
  });
});

describe('ShootingPracticeController.delete', () => {
  it('passes the authenticated subject to the service', async () => {
    const deletePractice = vi.fn().mockResolvedValue({ id: 42, deleted: true });
    const controller = new ShootingPracticeController({
      delete: deletePractice,
    } as unknown as ShootingPracticeService);

    await controller.delete(42, { sub: 'owner' } as UserDto);

    expect(deletePractice).toHaveBeenCalledWith(42, 'owner', undefined);
    await controller.delete(42, { sub: 'owner' } as UserDto, true);
    expect(deletePractice).toHaveBeenLastCalledWith(42, 'owner', true);
  });
});
