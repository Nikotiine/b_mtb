import {
  Column,
  Entity,
  ManyToOne,
  OneToMany,
  type Relation,
  Unique,
} from 'typeorm';

import { CustomBase } from './custom-base.js';
import { Factory } from './factory.entity.js';
import { Caliber } from './caliber.entity.js';
import { AmmunitionStock } from './ammuinition-stock.entity.js';

@Entity()
@Unique(['name', 'caliber', 'factory'])
export class Ammunition extends CustomBase {
  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @ManyToOne(() => Factory, (factory) => factory.ammunitions)
  factory: Relation<Factory>;

  @ManyToOne(() => Caliber, (caliber) => caliber.ammunitions)
  caliber: Relation<Caliber>;

  @Column({
    comment: 'Vitesse constructeur',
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
    scale: 4,
  })
  ballisticCoefficient: number;

  @OneToMany(() => AmmunitionStock, (stock) => stock.ammunition)
  stock: Relation<AmmunitionStock>[];
}
