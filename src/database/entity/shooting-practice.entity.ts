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
    default: 20,
  })
  temperature: number;

  @Column({
    comment: 'Taux d humidite',
    default: 60,
  })
  humidity: number;

  @Column({
    comment: 'vistesse du vent',
    default: 0,
  })
  windSpeed: number;

  @Column({
    comment: 'Direction du vent',
  })
  windDirection: string;

  @Column({
    comment: 'Pression atmos',
    default: 1013,
    type: 'numeric',
    precision: 10, // Nombre total de chiffres significatifs
    scale: 4,
  })
  pressure: number;

  @Column()
  notes: string;

  @Column({
    comment: 'Total des tirs',
    default: 0,
  })
  numberOfShots: number;

  @Column()
  userSubId: string;

  @Column({
    comment: 'Correction elevation',
    default: 0,
  })
  elevationCorrection: number;

  @Column({
    comment: 'Correction derive',
    default: 0,
  })
  driftCorrection: number;

  @Column({
    comment: 'Ecart type',
    default: 0,
  })
  standardDeviation: number;

  @Column({
    default: 0,
  })
  spread: number;

  @Column({
    default: 0,
    comment: 'Vitesse mun mini',
  })
  minAmmoSpeed: number;

  @Column({
    default: 0,
    comment: 'Vitesse mun maxi',
  })
  maxAmmoSpeed: number;
}
