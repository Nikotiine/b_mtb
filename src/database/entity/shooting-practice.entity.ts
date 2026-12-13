import { Column, Entity, ManyToOne, type Relation } from 'typeorm';
import { UserSetup } from './user-setup.entity.js';
import { Ammunition } from './ammunition.entity.js';
import { CustomBase } from './custom-base.js';

@Entity()
export class ShootingPractice extends CustomBase {
  @ManyToOne(() => UserSetup, (userSetup) => userSetup.shootingHistories)
  userSetup: Relation<UserSetup>;

  @ManyToOne(() => Ammunition)
  ammunition: Relation<Ammunition>;

  @Column({
    comment: 'Date de la seance',
  })
  shootingAt: Date;

  @Column({
    comment: 'Distance de la cible',
  })
  distance: number;

  @Column({
    comment: 'Nom du stand',
  })
  range: string;

  @Column({
    comment: 'Temparature lors de la seance',
  })
  temperature: number;

  @Column({
    comment: 'Taux d humidite',
  })
  humidity: number;

  @Column({
    comment: 'vistesse du vent',
  })
  windSpeed: number;

  @Column({
    comment: 'Direction du vent',
  })
  windDirection: string;

  @Column({
    comment: 'Pression atmos',
  })
  pressure: number;

  @Column()
  notes: string;

  @Column({
    comment: 'Total des tirs',
  })
  numberOfShots: number;
  @Column()
  userSubId: string;
}
