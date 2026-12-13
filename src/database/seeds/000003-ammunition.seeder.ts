import { DataSource } from 'typeorm';
import { Seeder, SeederFactoryManager } from 'typeorm-extension';
import { CreateAmmunitionDto } from '../../ammunition/dto/create-ammunition.dto.js';
import { Factory } from '../entity/factory.entity.js';
import { Caliber } from '../entity/caliber.entity.js';
import { Ammunition } from '../entity/ammunition.entity.js';
import { SeedEnumCaliber, SeedEnumFactory } from './seed.enum.js';

export default class AmmunitionSeeder implements Seeder {
  track = false;
  async run(
    dataSource: DataSource,
    factoryManager: SeederFactoryManager,
  ): Promise<any> {
    const factoryRepo = dataSource.getRepository(Factory);
    const caliberRepo = dataSource.getRepository(Caliber);

    const skFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.SK,
    });
    const gecoFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.GECO,
    });
    const winFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.WINCHESTER,
    });
    const sellierFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.SELLER_BELLOT,
    });
    const fiocchiFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.FIOCCHI,
    });
    const rwsFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.RWS,
    });
    const eleyFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.ELEY,
    });
    const normaFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.NORMA,
    });
    const partizanFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.PARTIZAN,
    });
    const fobFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.FOB,
    });
    const scorpionFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.SCORPION,
    });
    const hornadyFactory = await factoryRepo.findOneByOrFail({
      name: SeedEnumFactory.HORNADY,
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

    const ammunitions: CreateAmmunitionDto[] = [
      {
        name: 'Standard',
        factory: skFactory,
        caliber: caliber22,
        initialSpeed: 320,
        description: 'Jaune',
        weight: 40,
        ballisticCoefficient: 0.29,
      },
      {
        name: 'Riffle match',
        factory: skFactory,
        caliber: caliber22,
        initialSpeed: 320,
        description: 'Rouge',
        weight: 40,
        ballisticCoefficient: 0.29,
      },
      {
        name: 'Long range match',
        factory: skFactory,
        caliber: caliber22,
        initialSpeed: 320,
        description: 'Rose',
        weight: 40,
        ballisticCoefficient: 0.29,
      },
      {
        name: 'Hight velocity',
        factory: skFactory,
        caliber: caliber22,
        initialSpeed: 320,
        description: 'Orange',
        weight: 40,
        ballisticCoefficient: 0.29,
      },
      {
        name: 'Long range match',
        factory: rwsFactory,
        caliber: caliber22,
        initialSpeed: 350,
        description: 'Jaune',
        weight: 40,
        ballisticCoefficient: 0.29,
      },
      {
        name: 'Club',
        factory: rwsFactory,
        caliber: caliber22,
        initialSpeed: 310,
        description: 'Orange',
        weight: 40,
        ballisticCoefficient: 0.29,
      },
      {
        name: 'Riffle',
        factory: gecoFactory,
        caliber: caliber22,
        initialSpeed: 320,
        description: '',
        weight: 40,
        ballisticCoefficient: 0.29,
      },
      {
        name: 'Semi auto',
        factory: gecoFactory,
        caliber: caliber22,
        initialSpeed: 320,
        description: '',
        weight: 40,
        ballisticCoefficient: 0.29,
      },
      {
        name: 'Biathlon',
        factory: eleyFactory,
        caliber: caliber22,
        initialSpeed: 320,
        description: '',
        weight: 40,
        ballisticCoefficient: 0.29,
      },
      {
        name: 'Tac 22',
        factory: normaFactory,
        caliber: caliber22,
        initialSpeed: 320,
        description: '',
        weight: 40,
        ballisticCoefficient: 0.29,
      },
      {
        name: 'Eco speed',
        factory: normaFactory,
        caliber: caliber22,
        initialSpeed: 520,
        description: '',
        weight: 40,
        ballisticCoefficient: 0.29,
      },
      {
        name: 'Standard',
        factory: fiocchiFactory,
        caliber: caliber222,
        initialSpeed: 920,
        description: 'Rouge',
        weight: 50,
        ballisticCoefficient: 0.19,
      },
      {
        name: '55 grs FMJ',
        factory: partizanFactory,
        caliber: caliber222,
        initialSpeed: 920,
        description: 'Bleu',
        weight: 50,
        ballisticCoefficient: 0.19,
      },
      {
        name: 'FMJ soft point',
        factory: fiocchiFactory,
        caliber: caliber222,
        initialSpeed: 920,
        description: 'Noir',
        weight: 50,
        ballisticCoefficient: 0.19,
      },
      {
        name: '50 grs match',
        factory: hornadyFactory,
        caliber: caliber222,
        initialSpeed: 920,
        description: 'Rouge',
        weight: 50,
        ballisticCoefficient: 0.19,
      },
      {
        name: 'SoftHead',
        factory: rwsFactory,
        caliber: caliber222,
        initialSpeed: 920,
        description: 'Noir',
        weight: 50,
        ballisticCoefficient: 0.19,
      },
      {
        name: 'FMJ 124',
        factory: sellierFactory,
        caliber: caliber9mm,
        initialSpeed: 450,
        description: '',
        weight: 124,
        ballisticCoefficient: 0.459,
      },
      {
        name: 'Standard 9mm',
        factory: winFactory,
        caliber: caliber9mm,
        initialSpeed: 450,
        description: '',
        weight: 124,
        ballisticCoefficient: 0.459,
      },
      {
        name: '124 grains 9mm',
        factory: fiocchiFactory,
        caliber: caliber9mm,
        initialSpeed: 450,
        description: '',
        weight: 124,
        ballisticCoefficient: 0.459,
      },
      {
        name: '124 grains 9mm',
        factory: scorpionFactory,
        caliber: caliber9mm,
        initialSpeed: 450,
        description: '',
        weight: 124,
        ballisticCoefficient: 0.459,
      },
      {
        name: 'Low recoil',
        factory: gecoFactory,
        caliber: caliber12,
        initialSpeed: 450,
        description: '',
        weight: 124,
        ballisticCoefficient: 0.459,
      },
      {
        name: 'Slug',
        factory: fobFactory,
        caliber: caliber12,
        initialSpeed: 450,
        description: '',
        weight: 124,
        ballisticCoefficient: 0.459,
      },
    ];
    const repository = dataSource.getRepository(Ammunition);
    for (const ammo of ammunitions) {
      await repository.insert([
        {
          name: ammo.name,
          description: ammo.description,
          caliber: ammo.caliber,
          factory: ammo.factory,
          initialSpeed: ammo.initialSpeed,
          weight: ammo.weight,
          ballisticCoefficient: ammo.ballisticCoefficient,
        },
      ]);
    }
  }
}
