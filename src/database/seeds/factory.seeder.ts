import { Seeder, SeederFactoryManager } from 'typeorm-extension';
import { DataSource } from 'typeorm';
import { Factory } from '../entity/factory.entity.js';



export default class FactorySeeder implements Seeder {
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


    const factories= [
      {
        name: 'Winchester',
      },
      {
        name: 'CCI',
      },
      {
        name: 'Fiocci',
      },
      {
        name: 'SK',
      },
      {
        name: 'Lapua',
      },
      {
        name: 'RWS',
      },
      {
        name: 'Aguila',
      },
      {
        name: 'Sellier & Bellot',
      },
      {
        name: 'Partizan',
      },
      {
        name: 'Norma',
      },


    ];
    const repository = dataSource.getRepository(Factory);
    for (const factory of factories) {
      await repository.insert([
        {
          name: factory.name,
        },
      ]);
    }

    // ---------------------------------------------------
  }
}
