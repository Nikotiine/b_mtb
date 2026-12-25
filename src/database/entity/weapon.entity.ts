import { CustomBase } from './custom-base.js';
import {
  Check,
  Column,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  type Relation,
} from 'typeorm';
import { Factory } from './factory.entity.js';
import { Caliber } from './caliber.entity.js';
import { UserSetup } from './user-setup.entity.js';

@Entity()
@Index('UQ_weapon_identity', { synchronize: false })
@Check('CHK_weapon_barrel_length', '"barrelLength" > 0')
export class Weapon extends CustomBase {
  @Column({
    comment: 'Modele de l arme',
  })
  name: string;

  @Column({
    comment: 'Longueur du canon en pouce',
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: {
      to: (value: number) => value,
      from: (value: string) => Number(value),
    },
  })
  barrelLength: number;

  @Column({
    comment: 'Pas de rayure du canon',
  })
  strips: string;

  @ManyToOne(() => Factory, (factory) => factory.weapons, { nullable: false })
  factory: Relation<Factory>;

  @ManyToOne(() => Caliber, (caliber) => caliber.weapons, { nullable: false })
  caliber: Relation<Caliber>;

  @OneToMany(() => UserSetup, (userSetup) => userSetup.weapon)
  userSetups: Relation<UserSetup>[];
}
