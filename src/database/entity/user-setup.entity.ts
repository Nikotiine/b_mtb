import { Column, Entity, ManyToOne, OneToMany, type Relation } from 'typeorm';
import { Weapon } from './weapon.entity.js';
import { ShootingPractice } from './shooting-practice.entity.js';
import { CustomBase } from './custom-base.js';
import { Optic } from './optic.entity.js';

@Entity()
export class UserSetup extends CustomBase {
  @Column()
  userSubId: string;

  @ManyToOne(() => Weapon, (weapon) => weapon.userSetups)
  weapon: Relation<Weapon>;

  @ManyToOne(() => Optic)
  optic: Relation<Optic>;

  @OneToMany(
    () => ShootingPractice,
    (shootingHistory) => shootingHistory.userSetup,
  )
  shootingHistories: Relation<ShootingPractice>[];
}
