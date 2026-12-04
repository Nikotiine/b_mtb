import { Column, Entity, ManyToOne, OneToMany, type Relation } from 'typeorm';
import { Weapon } from './weapon.entity.js';
import { ShootingHistory } from './shooting-history.entity.js';
import { CustomBase } from './custom-base.js';

@Entity()
export class UserSetup extends CustomBase {
  @Column()
  userSubId: string;
  @ManyToOne(() => Weapon, (weapon) => weapon.userSetups)
  weapon: Relation<Weapon>;
  @OneToMany(
    () => ShootingHistory,
    (shootingHistory) => shootingHistory.userSetup,
  )
  shootingHistories: Relation<ShootingHistory>[];
}
