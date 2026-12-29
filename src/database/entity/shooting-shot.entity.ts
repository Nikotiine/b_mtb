import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  Unique,
  type Relation,
} from 'typeorm';
import { CustomBase } from './custom-base.js';
import { ShootingPractice } from './shooting-practice.entity.js';
import { decimalTransformer } from './decimal.transformer.js';

@Entity()
@Unique('UQ_shot_practice_number', ['shootingPracticeId', 'number'])
export class ShootingShot extends CustomBase {
  @ManyToOne(() => ShootingPractice, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shootingPracticeId' })
  shootingPractice: Relation<ShootingPractice>;

  @Column({ type: 'integer' })
  shootingPracticeId: number;

  @Column({ type: 'integer', comment: 'Numero du tir' })
  number: number;

  @Column({
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
    comment: 'Vitesse en m/s',
  })
  speed: number;

  @Column({
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
    comment: 'Ecart a la vitesse moyenne en m/s',
  })
  deviation: number;

  @Column({ default: '', comment: 'Heure du tir' })
  time: string;

  @Column({ default: '', comment: 'Ame nettoyee' })
  cleanBore: string;

  @Column({ default: '', comment: 'Ame froide' })
  coldBore: string;

  @Column({ default: '', comment: 'Notes de tir' })
  note: string;
}
