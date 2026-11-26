import { Column, Entity, Relation, OneToMany, Unique } from 'typeorm';
import { CustomBase } from './custom-base.js';
import { Ammunition } from './ammunition.entity.js';

@Entity()
@Unique(['name'])
export class Factory extends CustomBase {
  @Column()
  name: string;

  @OneToMany(() => Ammunition, (ammunition) => ammunition.factory)
  ammunitions: Relation<Ammunition>[];
}
