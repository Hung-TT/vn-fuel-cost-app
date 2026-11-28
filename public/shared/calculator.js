import { VEHICLE_PRESETS } from './vietnam-metadata.js';

/**
 * Validates numeric input and computes fuel volume, VND trip cost,
 * per-km cost, per-person split, and cross-vehicle comparisons.
 * Shared by both the Node.js API and the standalone PWA frontend.
 */
export function calculateTripCost(input, priceSnapshot) {
  const distanceKm = Number(input?.distanceKm);
  const consumptionValue = Number(input?.consumptionValue);
  const consumptionMode = input?.consumptionMode || 'l_per_100km';
  const roundTrip = Boolean(input?.roundTrip);
  const zone = Number(input?.zone) === 2 ? 2 : 1;
  const fuelId = input?.fuelId || 'ron95-iii';
  const customPriceRaw = input?.customPriceVnd;
  const tollFeeVnd = input?.tollFeeVnd === undefined || input?.tollFeeVnd === '' ? 0 : Number(input.tollFeeVnd);
  const passengers = input?.passengers === undefined || input?.passengers === '' ? 1 : Number(input.passengers);

  if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
    throw new Error('Quãng đường (km) phải là số lớn hơn 0.');
  }
  if (!Number.isFinite(consumptionValue) || consumptionValue <= 0) {
    throw new Error('Định mức tiêu thụ nhiên liệu phải lớn hơn 0.');
  }
  if (consumptionMode !== 'l_per_100km' && consumptionMode !== 'km_per_liter') {
    throw new Error('Đơn vị tiêu thụ phải là L/100km hoặc km/lít.');
  }
  if (!Number.isFinite(tollFeeVnd) || tollFeeVnd < 0) {
    throw new Error('Phí cầu đường / phụ phí không được âm.');
  }
  if (!Number.isFinite(passengers) || passengers < 1 || !Number.isInteger(passengers)) {
    throw new Error('Số người đi cùng phải là số nguyên >= 1.');
  }

  const items = priceSnapshot?.items || [];
  const selectedFuel = items.find((item) => item.id === fuelId) || items[0];

  let unitPriceVnd;
  let priceSourceLabel;
  if (customPriceRaw !== undefined && customPriceRaw !== null && customPriceRaw !== '' && Number(customPriceRaw) > 0) {
    unitPriceVnd = Math.round(Number(customPriceRaw));
    priceSourceLabel = 'Giá nhập thủ công';
  } else if (selectedFuel) {
    unitPriceVnd = zone === 2 ? selectedFuel.zone2Price : selectedFuel.zone1Price;
    priceSourceLabel = `${selectedFuel.name} (Vùng ${zone})`;
  } else {
    throw new Error('Không tìm thấy đơn giá nhiên liệu phù hợp.');
  }

  const totalDistanceKm = Number((roundTrip ? distanceKm * 2 : distanceKm).toFixed(2));
  const normalizedLPer100Km =
    consumptionMode === 'l_per_100km' ? consumptionValue : 100 / consumptionValue;
  const litersNeeded = (totalDistanceKm * normalizedLPer100Km) / 100;
  const fuelCostVnd = Math.round(litersNeeded * unitPriceVnd);
  const roundedTollVnd = Math.round(tollFeeVnd);
  const totalCostVnd = fuelCostVnd + roundedTollVnd;
  const fuelCostPerKmVnd = Math.round(fuelCostVnd / totalDistanceKm);
  const totalCostPerKmVnd = Math.round(totalCostVnd / totalDistanceKm);
  const costPerPersonVnd = Math.round(totalCostVnd / passengers);

  const comparisons = VEHICLE_PRESETS.map((preset) => {
    const presetFuel = items.find((item) => item.id === preset.defaultFuelId) || selectedFuel;
    const presetUnitPrice = presetFuel
      ? zone === 2
        ? presetFuel.zone2Price
        : presetFuel.zone1Price
      : unitPriceVnd;
    const presetLiters = (totalDistanceKm * preset.consumptionLPer100Km) / 100;
    const presetFuelCost = Math.round(presetLiters * presetUnitPrice);
    return {
      vehicleId: preset.id,
      vehicleName: preset.name,
      fuelName: presetFuel ? presetFuel.shortName : 'Tùy chọn',
      consumptionLPer100Km: preset.consumptionLPer100Km,
      litersNeeded: Number(presetLiters.toFixed(2)),
      fuelCostVnd: presetFuelCost,
      costPerKmVnd: Math.round(presetFuelCost / totalDistanceKm)
    };
  });

  return {
    input: {
      distanceKm,
      roundTrip,
      consumptionValue,
      consumptionMode,
      fuelId: selectedFuel?.id || fuelId,
      zone,
      unitPriceVnd,
      priceSourceLabel,
      tollFeeVnd: roundedTollVnd,
      passengers
    },
    result: {
      totalDistanceKm,
      normalizedLPer100Km: Number(normalizedLPer100Km.toFixed(2)),
      litersNeeded: Number(litersNeeded.toFixed(2)),
      fuelCostVnd,
      tollFeeVnd: roundedTollVnd,
      totalCostVnd,
      fuelCostPerKmVnd,
      totalCostPerKmVnd,
      costPerPersonVnd
    },
    comparisons
  };
}
