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
    const discovery = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.DISCOVERY_OPTIC,
    });
    const holosun = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.HOLOSUN,
    });
    const vortex = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.VORTEX,
    });
    const optics: OpticCreateDto[] = [
      {
        factory: discovery,
        name: 'HD2',
        bodyDiameter: 34,
        lensDiameter: 56,
        clickValue: '1/10',
        focalPlan: 'FFP',
        minZoom: 6,
        maxZoom: 30,
        opticUnit: 'MRAD',
        maxDrift: 30,
        maxElevation: 32,
      },
      {
        factory: holosun,
        name: '570C',
        bodyDiameter: 21,
        lensDiameter: 24,
        clickValue: '1/2',
        focalPlan: 'SFP',
        minZoom: 0,
        maxZoom: 0,
        opticUnit: 'MOA',
        maxDrift: 30,
        maxElevation: 32,
      },
      {
        factory: vortex,
        name: 'CrossFire 2',
        bodyDiameter: 21,
        lensDiameter: 21,
        clickValue: '1/2',
        focalPlan: 'SFP',
        minZoom: 0,
        maxZoom: 0,
        opticUnit: 'MOA',
        maxDrift: 30,
        maxElevation: 32,
      },
    ];
    const opticRepo = dataSource.getRepository(Optic);

    for (const optic of optics) {
      await opticRepo.insert({
        ...optic,
      });
    }
  }
}
