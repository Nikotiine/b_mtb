import {
  Column,
  Entity,
  Index,
  ManyToOne,
  VersionColumn,
  type Relation,
} from 'typeorm';
import { CustomBase } from './custom-base.js';
import { Ammunition } from './ammunition.entity.js';

@Entity()
@Index('UQ_stock_user_ammunition', ['userSubId', 'ammunition'], {
  unique: true,
  where: '"deletedAt" IS NULL',
})
export class AmmunitionStock extends CustomBase {
  @Column({
    comment: 'Quantite de boite',
  })
  boxQuantity: number;

  @Column({
    comment: 'Conditionement des boites',
    default: 50,
  })
  boxPackaging: number;

  @Column({
    comment: 'Quantite hors boite(relicat)',
    default: 0,
  })
  quantityOutOfBox: number;

  @ManyToOne(() => Ammunition, (ammunition) => ammunition.stock, {
    nullable: false,
  })
  ammunition: Relation<Ammunition>;

  @Column()
  userSubId: string;

  @VersionColumn()
  version: number;
}
