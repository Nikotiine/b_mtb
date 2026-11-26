import { Column, Entity, OneToMany, Relation } from 'typeorm';
import { Ammunition } from './ammunition.entity.js';
import { CustomBase } from './custom-base.js';

@Entity()
export class Caliber extends CustomBase {
  @Column({ unique: true })
  name: string;

  @Column()
  reference: string;

  @OneToMany(() => Ammunition, (ammunition) => ammunition.caliber)
  ammunitions: Relation<Ammunition>[];
}
