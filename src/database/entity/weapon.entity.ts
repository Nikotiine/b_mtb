import { CustomBase } from './custom-base.js';
import { Column, Entity, ManyToOne, OneToMany, type Relation } from 'typeorm';
import { Factory } from './factory.entity.js';
import { Caliber } from './caliber.entity.js';
import { UserSetup } from './user-setup.entity.js';

@Entity()
export class Weapon extends CustomBase {
  @Column({
    comment: 'Modele de l arme',
  })
  name: string;

  @Column({
    comment: 'Longueur du canon en pouce',
  })
  barrelLength: number;

  @Column({
    comment: 'Pas de rayure du canon',
  })
  strips: string;

  @ManyToOne(() => Factory, (factory) => factory.weapons)
  factory: Relation<Factory>;

  @ManyToOne(() => Caliber, (caliber) => caliber.weapons)
  caliber: Relation<Caliber>;

  @OneToMany(() => UserSetup, (userSetup) => userSetup.weapon)
  userSetups: Relation<UserSetup>[];
}
