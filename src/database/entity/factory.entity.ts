import { Column, Entity, OneToMany, Relation, Unique } from 'typeorm';
import { CustomBase } from './custom-base.js';
import { Ammunition } from './ammunition.entity.js';
import { Weapon } from './weapon.entity.js';

@Entity()
@Unique(['name'])
export class Factory extends CustomBase {
  @Column()
  name: string;

  @OneToMany(() => Ammunition, (ammunition) => ammunition.factory)
  ammunitions: Relation<Ammunition>[];

  @OneToMany(() => Weapon, (ammunition) => ammunition.caliber)
  weapons: Relation<Weapon>[];
}
