import { describe, expect, it } from 'vitest';
import { referenceLoad } from '../engine/__tests__/fixtures';
import { missingForDecision, quickWarnings } from './validation';

describe('quickWarnings', () => {
  it('is quiet for a normal load', () => {
    expect(quickWarnings(referenceLoad(), 3300)).toEqual({});
  });

  it('flags a likely extra zero in the rate', () => {
    expect(quickWarnings(referenceLoad(), 33000).gross).toMatch(/too high/);
  });

  it('asks for miles when only the rate is entered', () => {
    expect(quickWarnings(referenceLoad({ loadedMiles: 0 }), 3300).loadedMiles).toMatch(/loaded miles/);
  });

  it('flags empty diesel and implausible MPG', () => {
    const load = referenceLoad();
    const w = quickWarnings({ ...load, fuel: { ...load.fuel, dieselPrice: 0, mpg: 40 } }, 3300);
    expect(w.diesel).toMatch(/empty/);
    expect(w.mpg).toMatch(/25 MPG/);
  });

  it('flags deadhead far above loaded miles', () => {
    expect(quickWarnings(referenceLoad({ loadedMiles: 100, deadheadMiles: 300 }), 800).deadheadMiles).toBeDefined();
  });
});

describe('missingForDecision', () => {
  it('lists what is still empty', () => {
    expect(missingForDecision(referenceLoad({ loadedMiles: 0, deadheadMiles: 0 }), 0)).toEqual(['gross / rate', 'miles']);
    expect(missingForDecision(referenceLoad(), 3300)).toEqual([]);
  });
});
