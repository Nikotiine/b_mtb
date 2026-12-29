import {
  Check,
  Column,
  Entity,
  Index,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { CustomBase } from './custom-base.js';
import { Factory } from './factory.entity.js';

@Entity()
@Index('UQ_optic_identity', { synchronize: false })
@Check(
  'CHK_optic_positive_values',
  '"minZoom" >= 0 AND "maxZoom" >= 0 AND "bodyDiameter" >= 0 AND "lensDiameter" >= 0 AND "maxElevation" >= 0 AND "maxDrift" >= 0',
)
@Check('CHK_optic_zoom_range', '"minZoom" <= "maxZoom"')
@Check('CHK_optic_unit', `"opticUnit" IN ('MOA', 'MRAD')`)
@Check('CHK_optic_focal_plan', `"focalPlan" IN ('SFP', 'FFP')`)
export class Optic extends CustomBase {
  @ManyToOne(() => Factory, { nullable: false })
  factory: Relation<Factory>;

  @Column()
  name: string;

  @Column({
    comment: 'Zoom mini',
    default: 0,
  })
  minZoom: number;

  @Column({
    comment: 'Zoom Maxi',
    default: 0,
  })
  maxZoom: number;

  @Column({
    comment: 'Diametre du corps',
    default: 0,
  })
  bodyDiameter: number;

  @Column({
    comment: 'Diametre de la lentille',
    default: 0,
  })
  lensDiameter: number;

  @Column({
    comment: 'Elevation max',
    default: 0,
  })
  maxElevation: number;

  @Column({
    comment: 'Derive max',
    default: 0,
  })
  maxDrift: number;

  @Column({
    comment: 'Unite des tourelle (MOA/MRAD)',
    default: 'MOA',
  })
  opticUnit: string;

  @Column({
    comment: 'Plan focal',
    default: 'SFP',
  })
  focalPlan: string;

  @Column({
    comment: 'Valeur d un clic',
    default: '1/4',
  })
  clickValue: string;
}
