import {
  Column,
  Check,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  type Relation,
} from 'typeorm';

import { CustomBase } from './custom-base.js';
import { Factory } from './factory.entity.js';
import { Caliber } from './caliber.entity.js';
import { AmmunitionStock } from './ammuinition-stock.entity.js';

@Entity()
@Index('UQ_ammunition_identity', { synchronize: false })
@Check('CHK_ammunition_initial_speed', '"initialSpeed" > 0')
@Check('CHK_ammunition_weight', '"weight" > 0')
@Check('CHK_ammunition_ballistic_coefficient', '"ballisticCoefficient" > 0')
export class Ammunition extends CustomBase {
  @Column()
  name: string;

  @Column({ type: 'varchar', nullable: true })
  description: string | null;

  @ManyToOne(() => Factory, (factory) => factory.ammunitions, {
    nullable: false,
  })
  factory: Relation<Factory>;

  @ManyToOne(() => Caliber, (caliber) => caliber.ammunitions)
  caliber: Relation<Caliber>;

  @Column({
    comment: 'Vitesse constructeur',
    type: 'numeric',
    precision: 11,
    scale: 1,
    transformer: {
      to: (value: number) => value,
      from: (value: string) => Number(value),
    },
  })
  initialSpeed: number;

  @Column({
    comment: 'Poids de l ogive (en grains)',
  })
  weight: number;

  @Column({
    comment: 'Coefficiant ballisitique constructeur',
    type: 'numeric',
    precision: 10, // Nombre total de chiffres significatifs
    scale: 3,
    transformer: {
      to: (value: number) => value,
      from: (value: string) => Number(value),
    },
  })
  ballisticCoefficient: number;

  @OneToMany(() => AmmunitionStock, (stock) => stock.ammunition)
  stock: Relation<AmmunitionStock>[];
}
