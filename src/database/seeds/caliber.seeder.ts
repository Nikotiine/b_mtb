import { Seeder, SeederFactoryManager } from 'typeorm-extension';
import { DataSource } from 'typeorm';

import { Caliber } from '../entity/caliber.entity.js';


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
        name: '22LR',
        reference: '22LR',
      },
      {
        name: 'Cal.12',
        reference: '12',
      },
      {
        name: '9 MM',
        reference: '9PARA',
      },
      {
        name: '222 REM',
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
