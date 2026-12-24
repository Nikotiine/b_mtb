import type { UserDto } from '../auth/dto/user.dto.js';
import { UserSetupController } from './user-setup.controller.js';
import type { UserSetupService } from './user-setup.service.js';

describe('UserSetupController', () => {
  it('passes the authenticated subject and total to the counter service', async () => {
    const updateShotCount = vi
      .fn()
      .mockResolvedValue({ totalShots: 101, recordedShots: 100 });
    const controller = new UserSetupController({
      updateShotCount,
    } as unknown as UserSetupService);
    await controller.updateShotCount(1, { totalShots: 101 }, {
      sub: 'owner',
    } as UserDto);
    expect(updateShotCount).toHaveBeenCalledWith(1, 'owner', 101);
  });

  it('passes the authenticated subject to setup detail', async () => {
    const findById = vi.fn().mockResolvedValue({});
    const controller = new UserSetupController({
      findById,
    } as unknown as UserSetupService);
    await controller.findById(1, { sub: 'owner' } as UserDto);
    expect(findById).toHaveBeenCalledWith(1, 'owner');
  });
});
