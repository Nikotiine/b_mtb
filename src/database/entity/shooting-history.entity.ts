import { Column, Entity, ManyToOne, type Relation } from 'typeorm';
import { UserSetup } from './user-setup.entity.js';
import { Ammunition } from './ammunition.entity.js';
import { CustomBase } from './custom-base.js';

@Entity()
export class ShootingHistory extends CustomBase {
  @ManyToOne(() => UserSetup, (userSetup) => userSetup.shootingHistories)
  userSetup: Relation<UserSetup>;
  @ManyToOne(() => Ammunition)
  ammunition: Relation<Ammunition>;
  @Column()
  shootingAt: Date;
  @Column()
  distance: number;
  @Column()
  range: string;
  @Column()
  temperature: number;
  @Column()
  humidity: number;
  @Column()
  windSpeed: number;
  @Column()
  windDirection: string;
  @Column()
  pressure: number;
  @Column()
  notes: string;
  @Column()
  numberOfShots: number;
}
