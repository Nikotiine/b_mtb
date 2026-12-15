import { FilterConfig } from '../../utils/where-builder.js';
import { AmmunitionFilter } from './ammunition.filter.js';

export const ammunitionWhereFilterConfig: FilterConfig<AmmunitionFilter> = {
  factoryId: {
    type: 'relation-number',
    relation: 'factory',
    property: 'id',
  },
  caliberId: { type: 'relation-number', relation: 'caliber', property: 'id' },
  name: { type: 'string' },
  userSubId: {
    type: 'relation-string',
    relation: 'stock',
    property: 'userSubId',
  },
};
