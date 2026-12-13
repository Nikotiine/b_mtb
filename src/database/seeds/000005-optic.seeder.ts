import { DataSource } from 'typeorm';
import { Seeder, SeederFactoryManager } from 'typeorm-extension';
import { Factory } from '../entity/factory.entity.js';
import { SeedEnumFactory } from './seed.enum.js';
import { OpticCreateDto } from '../../optic/dto/opticCreate.dto.js';
import { Optic } from '../entity/optic.entity.js';

export default class OpticSeeder implements Seeder {
  track = false;
  async run(
    dataSource: DataSource,
    factoryManager: SeederFactoryManager,
  ): Promise<any> {
    const factoryRepo = dataSource.getRepository(Factory);
    const discoryFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.DISCOVERY_OPTIC,
    });
    const disco: OpticCreateDto = {
      factory: discoryFactory,
      name: 'HD2',
      bodyDiameter: 34,
      lensDiameter: 56,
      clickValue: '1/10',
      focalPlan: 'FPP',
      minZoom: 6,
      maxZoom: 30,
      opticUnit: 'MRAD',
      maxDrift: 30,
      maxElevation: 32,
    };
    const opticRepo = dataSource.getRepository(Optic);
    await opticRepo.insert({
      ...disco,
    });
  }
}
