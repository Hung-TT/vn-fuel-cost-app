import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FALLBACK_PRICE_SNAPSHOT } from '../../src/data/vietnam-metadata.js';
import { calculateTripCost } from '../../src/services/calculator.js';

describe('calculateTripCost', () => {
  it('calculates L/100km cost accurately for Zone 1 RON 95-III', () => {
    const out = calculateTripCost(
      {
        distanceKm: 100,
        roundTrip: false,
        consumptionValue: 6,
        consumptionMode: 'l_per_100km',
        fuelId: 'ron95-iii',
        zone: 1
      },
      FALLBACK_PRICE_SNAPSHOT
    );

    assert.equal(out.input.unitPriceVnd, 19050);
    assert.equal(out.result.totalDistanceKm, 100);
    assert.equal(out.result.litersNeeded, 6);
    assert.equal(out.result.fuelCostVnd, 114300);
    assert.equal(out.result.fuelCostPerKmVnd, 1143);
    assert.equal(out.result.totalCostVnd, 114300);
    assert.ok(out.comparisons.length >= 9);
    const transit16 = out.comparisons.find((c) => c.vehicleId === 'xe-du-lich-16');
    assert.ok(transit16);
    assert.equal(transit16.consumptionLPer100Km, 9.5);
  });

  it('calculates km/liter mode with round-trip, toll fees, and passenger split', () => {
    const out = calculateTripCost(
      {
        distanceKm: 120,
        roundTrip: true,
        consumptionValue: 40, // 40 km/lít = 2.5 L/100km
        consumptionMode: 'km_per_liter',
        fuelId: 'e5-ron92',
        zone: 2, // 18750 VND/lít
        tollFeeVnd: 70000,
        passengers: 2
      },
      FALLBACK_PRICE_SNAPSHOT
    );

    assert.equal(out.result.totalDistanceKm, 240);
    assert.equal(out.result.normalizedLPer100Km, 2.5);
    assert.equal(out.result.litersNeeded, 6);
    assert.equal(out.result.fuelCostVnd, 112500);
    assert.equal(out.result.totalCostVnd, 182500);
    assert.equal(out.result.costPerPersonVnd, 91250);
  });

  it('supports custom price override', () => {
    const out = calculateTripCost(
      {
        distanceKm: 50,
        consumptionValue: 2,
        consumptionMode: 'l_per_100km',
        customPriceVnd: 20000
      },
      FALLBACK_PRICE_SNAPSHOT
    );

    assert.equal(out.input.unitPriceVnd, 20000);
    assert.equal(out.result.litersNeeded, 1);
    assert.equal(out.result.fuelCostVnd, 20000);
  });

  it('rejects invalid distance, zero consumption, and negative tolls', () => {
    assert.throws(
      () => calculateTripCost({ distanceKm: 0, consumptionValue: 5 }, FALLBACK_PRICE_SNAPSHOT),
      /Quãng đường/
    );
    assert.throws(
      () => calculateTripCost({ distanceKm: 10, consumptionValue: 0 }, FALLBACK_PRICE_SNAPSHOT),
      /Định mức/
    );
    assert.throws(
      () =>
        calculateTripCost(
          { distanceKm: 10, consumptionValue: 5, tollFeeVnd: -1000 },
          FALLBACK_PRICE_SNAPSHOT
        ),
      /không được âm/
    );
  });
});
