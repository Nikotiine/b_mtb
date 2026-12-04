import { Seeder, SeederFactoryManager } from 'typeorm-extension';
import { DataSource } from 'typeorm';

import { Caliber } from '../entity/caliber.entity.js';
import { SeedEnumCaliber } from './seed.enum.js';

export default class CaliberSeeder implements Seeder {
  /**
   * Track seeder execution.
   *
   * Default: false
   */
  track = false;

  public async run(
    dataSource: DataSource,
    factoryManager: SeederFactoryManager,
  ): Promise<any> {
    const calibers = [
      {
        name: SeedEnumCaliber.CAL_22LR,
        reference: '22LR',
      },
      {
        name: SeedEnumCaliber.CAL_12,
        reference: '12',
      },
      {
        name: SeedEnumCaliber.CAL_9MM,
        reference: '9PARA',
      },
      {
        name: SeedEnumCaliber.CAL_222REM,
        reference: '222',
      },
    ];
    const repository = dataSource.getRepository(Caliber);
    for (const caliber of calibers) {
      await repository.insert([
        {
          name: caliber.name,
          reference: caliber.reference,
        },
      ]);
    }

    // ---------------------------------------------------
  }
}
