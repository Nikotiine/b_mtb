import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  VersionColumn,
  type Relation,
} from 'typeorm';
import { UserSetup } from './user-setup.entity.js';
import { Ammunition } from './ammunition.entity.js';
import { CustomBase } from './custom-base.js';
import { AmmunitionStock } from './ammuinition-stock.entity.js';
import { decimalTransformer } from './decimal.transformer.js';

@Entity()
@Check('CHK_practice_zeroing_distance', '"zeroingDistance" > 0')
export class ShootingPractice extends CustomBase {
  @ManyToOne(() => UserSetup, (userSetup) => userSetup.shootingHistories)
  userSetup: Relation<UserSetup>;

  @ManyToOne(() => Ammunition)
  ammunition: Relation<Ammunition>;

  @ManyToOne(() => AmmunitionStock, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'stockId' })
  stock: Relation<AmmunitionStock> | null;

  @Column({ type: 'integer', nullable: true })
  stockId: number | null;

  @Column({ type: 'integer', default: 0 })
  stockConsumed: number;

  @VersionColumn()
  version: number;

  @Column({
    comment: 'Date de la seance',
  })
  shootingAt: Date;

  @Column({
    comment: 'Distance de la cible',
  })
  distance: number;

  @Column({ type: 'integer' })
  zeroingDistance: number;

  @Column({
    comment: 'Nom du stand',
  })
  range: string;

  @Column({
    comment: 'Temparature lors de la seance',
    default: 20,
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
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
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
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
    scale: 2,
    transformer: decimalTransformer,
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
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  standardDeviation: number;

  @Column({
    default: 0,
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  spread: number;

  @Column({
    default: 0,
    comment: 'Vitesse mun mini',
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  minAmmoSpeed: number;

  @Column({
    default: 0,
    comment: 'Vitesse mun maxi',
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  maxAmmoSpeed: number;

  @Column({
    default: 0,
    comment: 'Vitesse moyenne',
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  averageSpeed: number;
}
