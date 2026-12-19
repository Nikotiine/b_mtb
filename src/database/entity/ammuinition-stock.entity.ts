import { Column, Entity, ManyToOne, type Relation } from 'typeorm';
import { CustomBase } from './custom-base.js';
import { Ammunition } from './ammunition.entity.js';

@Entity()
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

  @ManyToOne(() => Ammunition, (ammunition) => ammunition.stock)
  ammunition: Relation<Ammunition>;

  @Column()
  userSubId: string;
}
