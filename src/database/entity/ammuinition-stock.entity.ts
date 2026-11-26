import { Column, Entity, ManyToOne, type Relation } from 'typeorm';
import { CustomBase } from './custom-base.js';
import { Ammunition } from './ammunition.entity.js';

@Entity()
export class AmmunitionStock extends CustomBase {
  @Column()
  boxQuantity: number;
  @Column()
  boxPackaging: number;
  @Column()
  quantityOutOfBox: number;
  @ManyToOne(() => Ammunition, (ammunition) => ammunition.stock)
  ammunition: Relation<Ammunition>;
  @Column()
  userSubId: string;
}
