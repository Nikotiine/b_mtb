import { DataSource } from 'typeorm';
import { Seeder, SeederFactoryManager } from 'typeorm-extension';
import { Factory } from '../entity/factory.entity.js';
import { SeedEnumCaliber, SeedEnumFactory } from './seed.enum.js';
import { WeaponCreateDto } from '../../weapon/dto/weapon-create.dto.js';
import { Caliber } from '../entity/caliber.entity.js';
import { Weapon } from '../entity/weapon.entity.js';

export default class WeaponSeeder implements Seeder {
  track = false;
  async run(
    dataSource: DataSource,
    factoryManager: SeederFactoryManager,
  ): Promise<any> {
    const factoryRepo = dataSource.getRepository(Factory);
    const caliberRepo = dataSource.getRepository(Caliber);
    const czFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.CZ,
    });
    const kmrFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.KMR,
    });
    const shulbergFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.SHULBERG,
    });
    const heraFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.HERA_ARMS,
    });
    const swFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.SW,
    });
    const tanfoFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.TANFOGLIO,
    });
    const caliber9mm = await caliberRepo.findOneByOrFail({
      name: SeedEnumCaliber.CAL_9MM,
    });
    const caliber222 = await caliberRepo.findOneByOrFail({
      name: SeedEnumCaliber.CAL_222REM,
    });
    const caliber12 = await caliberRepo.findOneByOrFail({
      name: SeedEnumCaliber.CAL_12,
    });
    const caliber22 = await caliberRepo.findOneByOrFail({
      name: SeedEnumCaliber.CAL_22LR,
    });
    const weapons: WeaponCreateDto[] = [
      {
        name: '457 Varmint',
        factory: czFactory,
        caliber: caliber22,
        barrelLength: 20,
        strips: '1/16',
      },
      {
        name: 'Hera Arms H6',
        factory: heraFactory,
        caliber: caliber222,
        barrelLength: 18,
        strips: '1/14',
      },
      {
        name: 'Scorpion EVO 3 S1',
        factory: czFactory,
        caliber: caliber9mm,
        barrelLength: 16,
        strips: '1/10',
      },
      {
        name: 'Limited optics',
        factory: tanfoFactory,
        caliber: caliber9mm,
        barrelLength: 5,
        strips: '1/9',
      },
      {
        name: 'Pompe',
        factory: shulbergFactory,
        caliber: caliber12,
        barrelLength: 26,
        strips: 'NO STRIP',
      },
      {
        name: 'SO2 OPTICS',
        factory: kmrFactory,
        caliber: caliber22,
        barrelLength: 5,
        strips: '1/12',
      },
      {
        name: 'MP15 22',
        factory: swFactory,
        caliber: caliber22,
        barrelLength: 16,
        strips: '1/16',
      },
    ];
    const weaponRepository = dataSource.getRepository(Weapon);
    for (const weapon of weapons) {
      await weaponRepository.insert([
        {
          name: weapon.name,
          factory: weapon.factory,
          caliber: weapon.caliber,
          barrelLength: weapon.barrelLength,
          strips: weapon.strips,
        },
      ]);
    }
  }
}
