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

  @Column()
  initialSpeed: number;

  @OneToMany(() => AmmunitionStock, (stock) => stock.ammunition)
  stock: Relation<AmmunitionStock>[];
}
