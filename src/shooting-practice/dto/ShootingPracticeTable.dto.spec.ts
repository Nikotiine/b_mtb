import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { ShootingPracticeTableDto } from './ShootingPracticeTable.dto.js';
import { ShootingPracticeCreateDto } from './shootingPracticeCreate.dto.js';

const valid = {
  id: 1,
  version: 1,
  userSetupId: 1,
  range: 'Stand',
  numberOfShots: 10,
  distance: 100,
  zeroingDistance: 50,
  ammunition: 'Exemple',
  pressure: 1013.25,
  temperature: -2.35,
  humidity: 60,
  windSpeed: 3.75,
  windDirection: 'Nord',
  notes: '',
  shootingAt: '2026-01-01T10:00:00.000Z',
  elevationCorrection: 2,
  driftCorrection: 3,
  standardDeviation: 4,
  spread: 5,
  minAmmoSpeed: 500,
  maxAmmoSpeed: 600,
  averageSpeed: 330.5,
};

const shot = {
  number: 1,
  speed: 341,
  deviation: -10.5,
  time: '15:41:03',
  cleanBore: '',
  coldBore: '',
  note: '',
};

describe('ShootingPracticeTableDto validation', () => {
  it('accepts decimal chronograph values and shots on creation', () => {
    expect(
      validateSync(
        plainToInstance(ShootingPracticeCreateDto, {
          ...valid,
          spread: 17.5,
          standardDeviation: 3.4,
          shots: [shot],
        }),
      ),
    ).toEqual([]);
  });

  it.each([
    [[shot, shot]],
    [[{ ...shot, speed: -1 }]],
    [[{ ...shot, speed: '341' }]],
  ])('rejects invalid shots', (shots) => {
    const errors = validateSync(
      plainToInstance(ShootingPracticeCreateDto, { ...valid, shots }),
    );
    expect(errors.some((error) => error.property === 'shots')).toBe(true);
  });

  it('accepts two decimal places, an integer humidity and empty notes', () => {
    expect(
      validateSync(plainToInstance(ShootingPracticeTableDto, valid)),
    ).toEqual([]);
  });

  describe('ShootingPracticeCreateDto numeric validation', () => {
    it('accepts the same precision when creating a session', () => {
      expect(
        validateSync(plainToInstance(ShootingPracticeCreateDto, valid)),
      ).toEqual([]);
    });

    it.each([
      ['numberOfShots', 0],
      ['zeroingDistance', 0],
      ['zeroingDistance', 1.5],
      ['zeroingDistance', undefined],
      ['zeroingDistance', 2147483648],
      ['elevationCorrection', 1.5],
      ['driftCorrection', -2147483649],
      ['stockId', -1],
      ['humidity', 1.5],
      ['temperature', 2.123],
      ['windSpeed', ''],
      ['pressure', 1013.123],
    ])('rejects invalid %s when creating a session', (field, value) => {
      const errors = validateSync(
        plainToInstance(ShootingPracticeCreateDto, {
          ...valid,
          [field]: value,
        }),
      );
      expect(errors.some((error) => error.property === field)).toBe(true);
    });

    it('accepts signed integer corrections', () => {
      expect(
        validateSync(
          plainToInstance(ShootingPracticeCreateDto, {
            ...valid,
            elevationCorrection: -2,
            driftCorrection: -3,
          }),
        ),
      ).toEqual([]);
    });
  });

  it.each([
    ['humidity', 1.5],
    ['humidity', ''],
    ['humidity', 2147483648],
    ['temperature', 2.123],
    ['windSpeed', Number.NaN],
    ['pressure', Number.POSITIVE_INFINITY],
    ['pressure', 100000000],
    ['shootingAt', 'not a date'],
    ['id', undefined],
    ['version', undefined],
  ])('rejects invalid %s', (field, value) => {
    const errors = validateSync(
      plainToInstance(ShootingPracticeTableDto, { ...valid, [field]: value }),
    );
    expect(errors.some((error) => error.property === field)).toBe(true);
  });
});
