import { Seeder, SeederFactoryManager } from 'typeorm-extension';
import { DataSource } from 'typeorm';
import { Factory } from '../entity/factory.entity.js';
import { SeedEnumFactory } from './seed.enum.js';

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
    const factories = [
      {
        name: SeedEnumFactory.WINCHESTER,
      },
      {
        name: SeedEnumFactory.CCI,
      },
      {
        name: SeedEnumFactory.FIOCCHI,
      },
      {
        name: SeedEnumFactory.SK,
      },
      {
        name: SeedEnumFactory.RWS,
      },
      {
        name: SeedEnumFactory.SELLER_BELLOT,
      },
      {
        name: SeedEnumFactory.PARTIZAN,
      },
      {
        name: SeedEnumFactory.NORMA,
      },
      {
        name: SeedEnumFactory.GECO,
      },
      {
        name: SeedEnumFactory.ELEY,
      },
      {
        name: SeedEnumFactory.FOB,
      },
      {
        name: SeedEnumFactory.HORNADY,
      },
      {
        name: SeedEnumFactory.SCORPION,
      },
      {
        name: SeedEnumFactory.CZ,
      },
      {
        name: SeedEnumFactory.KMR,
      },
      {
        name: SeedEnumFactory.SHULBERG,
      },
      {
        name: SeedEnumFactory.HERA_ARMS,
      },
      {
        name: SeedEnumFactory.TANFOGLIO,
      },
      {
        name: SeedEnumFactory.SW,
      },
      {
        name: SeedEnumFactory.DISCOVERY_OPTIC,
      },
      {
        name: SeedEnumFactory.HOLOSUN,
      },
      {
        name: SeedEnumFactory.VORTEX,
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
