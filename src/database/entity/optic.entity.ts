import { Column, Entity, ManyToOne, OneToMany, type Relation } from 'typeorm';
import { CustomBase } from './custom-base.js';
import { Factory } from './factory.entity.js';
import { UserSetup } from './user-setup.entity.js';

@Entity()
export class Optic extends CustomBase {
  @ManyToOne(() => Factory)
  factory: Relation<Factory>;

  @Column()
  name: string;

  @Column({
    comment: 'Zoom mini',
  })
  minZoom: number;

  @Column({
    comment: 'Zoom Maxi',
  })
  maxZoom: number;

  @Column({
    comment: 'Diametre du corps',
  })
  bodyDiameter: number;

  @Column({
    comment: 'Diametre de la lentille',
  })
  lensDiameter: number;

  @Column({
    comment: 'Elevation max',
  })
  maxElevation: number;

  @Column({
    comment: 'Derive max',
  })
  maxDrift: number;

  @Column({
    comment: 'Unite des tourelle (MOA/MRAD)',
  })
  opticUnit: string;

  @Column({
    comment: 'Plan focal',
  })
  focalPlan: string;

  @Column({
    comment: 'Valeur d un clic',
  })
  clickValue: string;
}
