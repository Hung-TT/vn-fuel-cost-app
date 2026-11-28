import {
  FALLBACK_PRICE_SNAPSHOT,
  PROVINCE_ZONES,
  ROUTE_PRESETS,
  VEHICLE_PRESETS
} from './shared/vietnam-metadata.js';
import { calculateTripCost } from './shared/calculator.js';
import { VIETNAM_LOCATIONS } from './shared/vietnam-locations.js';
import { calculateRouteDistance, formatDurationVi } from './shared/route-service.js';

const STORAGE_KEYS = {
  trips: 'xangviet.trips.v1',
  prefs: 'xangviet.prefs.v1',
  prices: 'xangviet.prices.v1'
};

const state = {
  prices: null,
  metadata: {
    provinces: PROVINCE_ZONES,
    vehicles: VEHICLE_PRESETS,
    routes: ROUTE_PRESETS
  },
  zone: 1,
  selectedFuelId: 'ron95-iii',
  trips: [],
  lastCalculation: null,
  backendAvailable: false,
  activeTab: 'calc',
  deferredInstallPrompt: null
};

const els = {
  provinceSelect: document.getElementById('provinceSelect'),
  zoneBtn1: document.getElementById('zoneBtn1'),
  zoneBtn2: document.getElementById('zoneBtn2'),
  activeZonePill: document.getElementById('activeZonePill'),
  activeFuelQuickPill: document.getElementById('activeFuelQuickPill'),
  jumpPricesBtn: document.getElementById('jumpPricesBtn'),
  refreshBtn: document.getElementById('refreshBtn'),
  refreshIcon: document.getElementById('refreshIcon'),
  installAppBtn: document.getElementById('installAppBtn'),
  installModal: document.getElementById('installModal'),
  closeInstallModalBtn: document.getElementById('closeInstallModalBtn'),
  sourceStatusBadge: document.getElementById('sourceStatusBadge'),
  effectiveLabel: document.getElementById('effectiveLabel'),
  fetchedAtLabel: document.getElementById('fetchedAtLabel'),
  warningBanner: document.getElementById('warningBanner'),
  priceTableBody: document.getElementById('priceTableBody'),
  routePresets: document.getElementById('routePresets'),
  originInput: document.getElementById('originInput'),
  destinationInput: document.getElementById('destinationInput'),
  swapRouteBtn: document.getElementById('swapRouteBtn'),
  calcRouteBtn: document.getElementById('calcRouteBtn'),
  vnLocationList: document.getElementById('vnLocationList'),
  routeResultInfo: document.getElementById('routeResultInfo'),
  vehicleSelect: document.getElementById('vehicleSelect'),
  distanceInput: document.getElementById('distanceInput'),
  roundTripInput: document.getElementById('roundTripInput'),
  consumptionInput: document.getElementById('consumptionInput'),
  consumptionModeSelect: document.getElementById('consumptionModeSelect'),
  fuelSelect: document.getElementById('fuelSelect'),
  customPriceInput: document.getElementById('customPriceInput'),
  tollInput: document.getElementById('tollInput'),
  passengersInput: document.getElementById('passengersInput'),
  calcError: document.getElementById('calcError'),
  totalCostValue: document.getElementById('totalCostValue'),
  priceSourceNote: document.getElementById('priceSourceNote'),
  costBreakdownNote: document.getElementById('costBreakdownNote'),
  costPerKmValue: document.getElementById('costPerKmValue'),
  litersValue: document.getElementById('litersValue'),
  totalDistanceValue: document.getElementById('totalDistanceValue'),
  costPerPersonValue: document.getElementById('costPerPersonValue'),
  mobileLiveSummaryBtn: document.getElementById('mobileLiveSummaryBtn'),
  mobileLiveTotalValue: document.getElementById('mobileLiveTotalValue'),
  mobileLiveMetaValue: document.getElementById('mobileLiveMetaValue'),
  resultPanel: document.getElementById('resultPanel'),
  tripLabelInput: document.getElementById('tripLabelInput'),
  saveTripBtn: document.getElementById('saveTripBtn'),
  shareResultBtn: document.getElementById('shareResultBtn'),
  comparisonHint: document.getElementById('comparisonHint'),
  comparisonList: document.getElementById('comparisonList'),
  tripHistoryList: document.getElementById('tripHistoryList'),
  savedTripsBadge: document.getElementById('savedTripsBadge'),
  runtimeModeNote: document.getElementById('runtimeModeNote'),
  toast: document.getElementById('toast')
};

const vndFormatter = new Intl.NumberFormat('vi-VN');
let toastTimer = null;

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message) {
  if (!els.toast) return;
  els.toast.textContent = message;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.add('hidden');
  }, 2600);
}

function readStorageJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorageJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

function savePreferences() {
  writeStorageJson(STORAGE_KEYS.prefs, {
    provinceCode: els.provinceSelect.value,
    zone: state.zone,
    vehicleId: els.vehicleSelect.value,
    fuelId: state.selectedFuelId,
    consumptionValue: Number(els.consumptionInput.value) || 6.3,
    consumptionMode: els.consumptionModeSelect.value
  });
}

function restorePreferences() {
  const prefs = readStorageJson(STORAGE_KEYS.prefs, null);
  if (!prefs) return;
  if (prefs.provinceCode && state.metadata.provinces.some((p) => p.code === prefs.provinceCode)) {
    els.provinceSelect.value = prefs.provinceCode;
  }
  if (prefs.zone === 1 || prefs.zone === 2) {
    state.zone = prefs.zone;
  }
  if (prefs.vehicleId) {
    els.vehicleSelect.value = prefs.vehicleId;
  }
  if (prefs.fuelId) {
    state.selectedFuelId = prefs.fuelId;
  }
  if (prefs.consumptionMode) {
    els.consumptionModeSelect.value = prefs.consumptionMode;
  }
  if (prefs.consumptionValue > 0) {
    els.consumptionInput.value = prefs.consumptionValue;
  }
}

function formatVnd(amount) {
  return `${vndFormatter.format(Math.round(amount || 0))} đ`;
}

function formatDelta(value) {
  if (!value) {
    return '<span class="delta delta--flat">0</span>';
  }
  if (value > 0) {
    return `<span class="delta delta--up">+${vndFormatter.format(value)}</span>`;
  }
  return `<span class="delta delta--down">${vndFormatter.format(value)}</span>`;
}

function categoryLabel(cat) {
  if (cat === 'gasoline') return 'Xăng';
  if (cat === 'diesel') return 'Dầu Diesel';
  return 'Dầu hỏa';
}

function setActiveTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll('[data-tab-panel]').forEach((panel) => {
    panel.classList.toggle('is-active', panel.dataset.tabPanel === tabName);
  });
  document.querySelectorAll('[data-tab-target]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.tabTarget === tabName);
  });
  if (window.innerWidth < 960) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function updateQuickFuelPill() {
  if (!els.activeFuelQuickPill || !state.prices?.items?.length) return;
  const item =
    state.prices.items.find((fuel) => fuel.id === state.selectedFuelId) || state.prices.items[0];
  const price = state.zone === 2 ? item.zone2Price : item.zone1Price;
  els.activeFuelQuickPill.textContent = `${item.shortName}: ${vndFormatter.format(price)} đ`;
}

function setZone(zone) {
  state.zone = Number(zone) === 2 ? 2 : 1;
  els.zoneBtn1.classList.toggle('active', state.zone === 1);
  els.zoneBtn2.classList.toggle('active', state.zone === 2);
  els.activeZonePill.textContent = `Vùng ${state.zone}`;
  updateQuickFuelPill();
  renderPriceTable();
  runCalculation();
  savePreferences();
}

function renderStatusBar() {
  if (!state.prices) return;
  const statusMap = {
    live: { label: 'Trực tuyến', cls: 'badge badge--live' },
    cached: { label: 'Bộ nhớ đệm', cls: 'badge badge--cached' },
    fallback: { label: 'Tham chiếu', cls: 'badge badge--fallback' }
  };
  const badge = statusMap[state.prices.status] || statusMap.fallback;
  els.sourceStatusBadge.textContent = badge.label;
  els.sourceStatusBadge.className = badge.cls;
  els.effectiveLabel.textContent = `${state.prices.effectiveLabel} • Nguồn: ${state.prices.source}`;

  const fetchedDate = state.prices.fetchedAt ? new Date(state.prices.fetchedAt) : null;
  els.fetchedAtLabel.textContent =
    fetchedDate && !Number.isNaN(fetchedDate.getTime())
      ? `Cập nhật lúc ${fetchedDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} ${fetchedDate.toLocaleDateString('vi-VN')}`
      : '';

  if (state.prices.warning) {
    els.warningBanner.textContent = state.prices.warning;
    els.warningBanner.classList.remove('hidden');
  } else {
    els.warningBanner.classList.add('hidden');
  }
}

function renderPriceTable() {
  if (!state.prices?.items?.length) return;

  els.priceTableBody.innerHTML = state.prices.items
    .map((item) => {
      const isSelected = item.id === state.selectedFuelId;
      const z1Class = state.zone === 1 ? 'price-active' : 'price-secondary';
      const z2Class = state.zone === 2 ? 'price-active' : 'price-secondary';
      const deltaVal = item.changeCurrent !== 0 ? item.changeCurrent : item.changePrevious;
      return `
        <tr data-fuel-id="${escapeHtml(item.id)}" class="${isSelected ? 'selected' : ''}">
          <td>
            <span class="fuel-name">${escapeHtml(item.name)}</span>
            <span class="fuel-cat">${escapeHtml(categoryLabel(item.category))}</span>
          </td>
          <td class="num ${z1Class}" data-zone-label="Vùng 1">${vndFormatter.format(item.zone1Price)} đ</td>
          <td class="num ${z2Class}" data-zone-label="Vùng 2">${vndFormatter.format(item.zone2Price)} đ</td>
          <td class="num">${formatDelta(deltaVal)}</td>
        </tr>
      `;
    })
    .join('');

  els.priceTableBody.querySelectorAll('tr[data-fuel-id]').forEach((row) => {
    row.addEventListener('click', () => {
      state.selectedFuelId = row.dataset.fuelId;
      els.fuelSelect.value = state.selectedFuelId;
      updateQuickFuelPill();
      renderPriceTable();
      runCalculation();
      savePreferences();
      showToast(`Đã chọn ${els.fuelSelect.selectedOptions[0]?.textContent || 'nhiên liệu mới'}`);
      if (window.innerWidth < 960) {
        setActiveTab('calc');
      }
    });
  });
}

function renderMetadata() {
  els.provinceSelect.innerHTML = state.metadata.provinces
    .map((p) => `<option value="${escapeHtml(p.code)}">${escapeHtml(p.name)} (V${p.zone})</option>`)
    .join('');

  els.vehicleSelect.innerHTML = [
    ...state.metadata.vehicles.map(
      (v) => `<option value="${escapeHtml(v.id)}">${escapeHtml(v.name)} — ${v.consumptionLPer100Km} L/100km</option>`
    ),
    '<option value="custom">Tự nhập định mức riêng</option>'
  ].join('');
  els.vehicleSelect.value = 'oto-sedan';

  els.routePresets.innerHTML = state.metadata.routes
    .map(
      (r) =>
        `<button type="button" class="chip" data-route-id="${escapeHtml(r.id)}">${escapeHtml(r.label)}</button>`
    )
    .join('');

  if (els.vnLocationList) {
    els.vnLocationList.innerHTML = VIETNAM_LOCATIONS
      .map((loc) => `<option value="${escapeHtml(loc.name)}"></option>`)
      .join('');
  }

  els.routePresets.querySelectorAll('.chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const route = state.metadata.routes.find((r) => r.id === btn.dataset.routeId);
      if (!route) return;
      els.distanceInput.value = route.distanceKm;
      els.roundTripInput.checked = Boolean(route.roundTrip);
      els.tripLabelInput.value = route.label;
      const parts = route.label.replace(/\s*\([^)]*\)\s*$/, '').split(/\s*[–-]\s*/);
      if (parts.length === 2 && els.originInput && els.destinationInput) {
        els.originInput.value = parts[0].trim();
        els.destinationInput.value = parts[1].trim();
      }
      if (els.routeResultInfo) {
        els.routeResultInfo.classList.add('hidden');
      }
      runCalculation();
    });
  });
}

function renderFuelSelect() {
  if (!state.prices?.items?.length) return;
  els.fuelSelect.innerHTML = state.prices.items
    .map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`)
    .join('');
  if (!state.prices.items.some((i) => i.id === state.selectedFuelId)) {
    state.selectedFuelId = state.prices.items[0].id;
  }
  els.fuelSelect.value = state.selectedFuelId;
  updateQuickFuelPill();
}

function renderComparisons(comparisons, totalDistanceKm) {
  if (!comparisons?.length) {
    els.comparisonList.innerHTML = '';
    return;
  }
  els.comparisonHint.textContent = `Ước tính chi phí nhiên liệu cho ${totalDistanceKm} km (Vùng ${state.zone})`;
  const maxCost = Math.max(...comparisons.map((c) => c.fuelCostVnd), 1);

  const selectedVehicleId = els.vehicleSelect.value;
  els.comparisonList.innerHTML = comparisons
    .map((c) => {
      const widthPct = Math.max(8, Math.round((c.fuelCostVnd / maxCost) * 100));
      const isCurrent = c.vehicleId === selectedVehicleId;
      return `
        <div class="comp-item${isCurrent ? ' is-current' : ''}">
          <div class="comp-item__top">
            <span class="comp-item__name">${escapeHtml(c.vehicleName)}</span>
            <span class="comp-item__meta">${formatVnd(c.fuelCostVnd)} • ${vndFormatter.format(c.costPerKmVnd)} đ/km (${c.litersNeeded} lít)</span>
          </div>
          <div class="comp-bar-track">
            <div class="comp-bar-fill" style="width: ${widthPct}%"></div>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderTrips() {
  if (els.savedTripsBadge) {
    els.savedTripsBadge.textContent = String(state.trips.length);
    els.savedTripsBadge.classList.toggle('hidden', state.trips.length === 0);
  }

  if (!state.trips.length) {
    els.tripHistoryList.innerHTML = '<p class="empty-state">Chưa có lộ trình nào được lưu.</p>';
    return;
  }

  els.tripHistoryList.innerHTML = state.trips
    .map(
      (trip) => `
      <div class="trip-item">
        <div>
          <div class="trip-item__title">${escapeHtml(trip.label)}</div>
          <div class="trip-item__sub">
            ${trip.result.totalDistanceKm} km • ${trip.result.litersNeeded} lít • <strong>${formatVnd(trip.result.totalCostVnd)}</strong> (${vndFormatter.format(trip.result.totalCostPerKmVnd)} đ/km)
          </div>
        </div>
        <div class="trip-item__actions">
          <button type="button" class="btn btn--ghost" data-load-trip="${escapeHtml(trip.id)}">Nạp lại</button>
          <button type="button" class="btn btn--danger-ghost" data-delete-trip="${escapeHtml(trip.id)}">Xóa</button>
        </div>
      </div>
    `
    )
    .join('');

  els.tripHistoryList.querySelectorAll('[data-load-trip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const trip = state.trips.find((t) => t.id === btn.dataset.loadTrip);
      if (!trip) return;
      els.distanceInput.value = trip.input.distanceKm;
      els.roundTripInput.checked = Boolean(trip.input.roundTrip);
      els.consumptionInput.value = trip.input.consumptionValue;
      els.consumptionModeSelect.value = trip.input.consumptionMode;
      els.tollInput.value = trip.input.tollFeeVnd || 0;
      els.passengersInput.value = trip.input.passengers || 1;
      els.tripLabelInput.value = trip.label;
      state.selectedFuelId = trip.input.fuelId;
      els.fuelSelect.value = trip.input.fuelId;
      setZone(trip.input.zone);
      showToast(`Đã nạp lại lộ trình "${trip.label}"`);
      if (window.innerWidth < 960) {
        setActiveTab('calc');
      }
    });
  });

  els.tripHistoryList.querySelectorAll('[data-delete-trip]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.deleteTrip;
      if (state.backendAvailable) {
        try {
          const res = await fetch(`/api/trips/${encodeURIComponent(id)}`, { method: 'DELETE' });
          if (res.ok) {
            await fetchTrips();
            showToast('Đã xóa lộ trình');
            return;
          }
        } catch {
          // Fall back to local deletion below if offline.
        }
      }
      state.trips = state.trips.filter((t) => t.id !== id);
      writeStorageJson(STORAGE_KEYS.trips, state.trips);
      renderTrips();
      showToast('Đã xóa lộ trình');
    });
  });
}

function getCurrentCalcPayload() {
  return {
    distanceKm: Number(els.distanceInput.value),
    roundTrip: els.roundTripInput.checked,
    consumptionValue: Number(els.consumptionInput.value),
    consumptionMode: els.consumptionModeSelect.value,
    fuelId: els.fuelSelect.value || state.selectedFuelId,
    zone: state.zone,
    customPriceVnd: els.customPriceInput.value ? Number(els.customPriceInput.value) : null,
    tollFeeVnd: els.tollInput.value ? Number(els.tollInput.value) : 0,
    passengers: els.passengersInput.value ? Number(els.passengersInput.value) : 1
  };
}

function runCalculation() {
  if (!state.prices) return;
  const payload = getCurrentCalcPayload();

  try {
    const data = calculateTripCost(payload, state.prices);
    els.calcError.classList.add('hidden');
    state.lastCalculation = data;

    els.totalCostValue.textContent = formatVnd(data.result.totalCostVnd);
    els.priceSourceNote.textContent = `${data.input.priceSourceLabel}: ${vndFormatter.format(data.input.unitPriceVnd)} đ/lít`;

    if (data.result.tollFeeVnd > 0) {
      els.costBreakdownNote.textContent = `Xăng/dầu: ${formatVnd(data.result.fuelCostVnd)} + Cầu đường: ${formatVnd(data.result.tollFeeVnd)}`;
      els.costBreakdownNote.classList.remove('hidden');
    } else {
      els.costBreakdownNote.classList.add('hidden');
    }

    els.costPerKmValue.textContent = `${vndFormatter.format(data.result.totalCostPerKmVnd)} đ/km`;
    els.litersValue.textContent = `${data.result.litersNeeded} lít`;
    els.totalDistanceValue.textContent = `${data.result.totalDistanceKm} km`;
    els.costPerPersonValue.textContent =
      data.input.passengers > 1
        ? `${formatVnd(data.result.costPerPersonVnd)} (${data.input.passengers} người)`
        : formatVnd(data.result.totalCostVnd);

    if (els.mobileLiveTotalValue) {
      els.mobileLiveTotalValue.textContent = formatVnd(data.result.totalCostVnd);
    }
    if (els.mobileLiveMetaValue) {
      els.mobileLiveMetaValue.textContent = `${data.result.litersNeeded} lít • ${vndFormatter.format(data.result.totalCostPerKmVnd)} đ/km ↓`;
    }

    renderComparisons(data.comparisons, data.result.totalDistanceKm);
  } catch (err) {
    els.calcError.textContent = err.message || 'Tham số không hợp lệ.';
    els.calcError.classList.remove('hidden');
  }
}

async function fetchJsonWithTimeout(url, timeoutMs = 3500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error('Non-JSON response');
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchPrices(refresh = false) {
  els.refreshBtn.disabled = true;
  els.refreshIcon.classList.add('is-spinning');

  try {
    let snapshot = null;

    if (state.backendAvailable) {
      try {
        snapshot = await fetchJsonWithTimeout(`/api/fuel-prices${refresh ? '?refresh=1' : ''}`, 8000);
      } catch {
        snapshot = null;
      }
    }

    if (!snapshot) {
      try {
        const staticSnapshot = await fetchJsonWithTimeout(`./prices.json${refresh ? `?t=${Date.now()}` : ''}`, 4500);
        if (staticSnapshot && Array.isArray(staticSnapshot.items) && staticSnapshot.items.length >= 4) {
          snapshot = staticSnapshot;
        }
      } catch {
        snapshot = null;
      }
    }

    if (!snapshot) {
      const cachedLocal = readStorageJson(STORAGE_KEYS.prices, null);
      if (cachedLocal && Array.isArray(cachedLocal.items) && cachedLocal.items.length >= 4) {
        snapshot = {
          ...cachedLocal,
          status: 'cached',
          warning: 'Đang ngoại tuyến — hiển thị bảng giá đã lưu gần nhất trên thiết bị.'
        };
      } else {
        snapshot = {
          ...FALLBACK_PRICE_SNAPSHOT,
          warning: 'Không thể tải dữ liệu mới — đang dùng bảng giá tham chiếu mặc định.'
        };
      }
    } else {
      writeStorageJson(STORAGE_KEYS.prices, snapshot);
    }

    state.prices = snapshot;
    renderStatusBar();
    renderFuelSelect();
    renderPriceTable();
    runCalculation();

    if (refresh) {
      showToast('Đã cập nhật bảng giá mới nhất');
    }
  } finally {
    els.refreshBtn.disabled = false;
    els.refreshIcon.classList.remove('is-spinning');
  }
}

async function fetchTrips() {
  if (state.backendAvailable) {
    try {
      const data = await fetchJsonWithTimeout('/api/trips', 3000);
      state.trips = data.items || [];
      writeStorageJson(STORAGE_KEYS.trips, state.trips);
      renderTrips();
      return;
    } catch {
      // Fall back to local storage.
    }
  }
  state.trips = readStorageJson(STORAGE_KEYS.trips, []);
  renderTrips();
}

async function saveCurrentTrip() {
  if (!state.lastCalculation) {
    runCalculation();
  }
  if (!state.lastCalculation) return;

  const payload = getCurrentCalcPayload();
  const label =
    els.tripLabelInput.value.trim() ||
    `${state.lastCalculation.result.totalDistanceKm} km (${state.lastCalculation.input.priceSourceLabel})`;

  if (state.backendAvailable) {
    try {
      const res = await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, label })
      });
      if (res.ok) {
        els.tripLabelInput.value = '';
        await fetchTrips();
        showToast('Đã lưu lộ trình');
        return;
      }
    } catch {
      // Fall back to local persistence.
    }
  }

  const record = {
    id: globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `trip-${Date.now()}`,
    label: label.slice(0, 120),
    createdAt: new Date().toISOString(),
    input: state.lastCalculation.input,
    result: state.lastCalculation.result
  };
  state.trips = [record, ...state.trips].slice(0, 50);
  writeStorageJson(STORAGE_KEYS.trips, state.trips);
  els.tripLabelInput.value = '';
  renderTrips();
  showToast('Đã lưu lộ trình vào máy');
}

async function shareCurrentResult() {
  if (!state.lastCalculation) return;
  const { input, result } = state.lastCalculation;
  const tripName = els.tripLabelInput.value.trim();
  const lines = [
    `⛽ Xăng Việt${tripName ? ` — ${tripName}` : ''}`,
    `• Quãng đường: ${result.totalDistanceKm} km${input.roundTrip ? ' (khứ hồi)' : ''}`,
    `• Nhiên liệu: ${input.priceSourceLabel} (${vndFormatter.format(input.unitPriceVnd)} đ/lít)`,
    `• Tiêu thụ: ${result.litersNeeded} lít (${result.normalizedLPer100Km} L/100km)`,
    `• Tổng chi phí: ${formatVnd(result.totalCostVnd)} (${vndFormatter.format(result.totalCostPerKmVnd)} đ/km)`
  ];
  if (input.passengers > 1) {
    lines.push(`• Chia ${input.passengers} người: ${formatVnd(result.costPerPersonVnd)}/người`);
  }
  const shareText = lines.join('\n');

  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Chi phí xăng dầu — Xăng Việt',
        text: shareText
      });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }

  try {
    await navigator.clipboard.writeText(shareText);
    showToast('Đã sao chép kết quả để gửi Zalo/Messenger');
  } catch {
    showToast('Không thể sao chép tự động trên trình duyệt này');
  }
}

function setupInstallExperience() {
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (isStandalone) return;

  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (isIos) {
    els.installAppBtn.classList.remove('hidden');
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    state.deferredInstallPrompt = event;
    els.installAppBtn.classList.remove('hidden');
  });

  window.addEventListener('appinstalled', () => {
    state.deferredInstallPrompt = null;
    els.installAppBtn.classList.add('hidden');
    showToast('Đã cài Xăng Việt thành công!');
  });

  els.installAppBtn.addEventListener('click', async () => {
    if (state.deferredInstallPrompt) {
      state.deferredInstallPrompt.prompt();
      const choice = await state.deferredInstallPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        state.deferredInstallPrompt = null;
      }
      return;
    }
    els.installModal.classList.remove('hidden');
  });

  els.closeInstallModalBtn.addEventListener('click', () => {
    els.installModal.classList.add('hidden');
  });

  els.installModal.addEventListener('click', (event) => {
    if (event.target === els.installModal) {
      els.installModal.classList.add('hidden');
    }
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          reg.update().catch(() => {});
        })
        .catch(() => {
          // Non-blocking: app still works normally without SW.
        });
    });
  }
}

async function handleRouteLookup() {
  const originText = els.originInput?.value.trim() || '';
  const destText = els.destinationInput?.value.trim() || '';

  if (!originText || !destText) {
    if (els.routeResultInfo) {
      els.routeResultInfo.classList.remove('hidden');
      els.routeResultInfo.classList.add('is-error');
      els.routeResultInfo.textContent = 'Vui lòng nhập cả điểm xuất phát và điểm đến.';
    }
    return;
  }

  els.calcRouteBtn.disabled = true;
  els.calcRouteBtn.textContent = 'Đang tìm...';

  try {
    const route = await calculateRouteDistance(originText, destText);
    els.distanceInput.value = route.distanceKm;
    const cleanOrigin = route.origin.name.replace(/\s*\([^)]*\)$/, '');
    const cleanDest = route.destination.name.replace(/\s*\([^)]*\)$/, '');
    els.tripLabelInput.value = `${cleanOrigin} – ${cleanDest}`;

    runCalculation();
    savePreferences();

    if (els.routeResultInfo) {
      const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(`${route.origin.lat},${route.origin.lng}`)}&destination=${encodeURIComponent(`${route.destination.lat},${route.destination.lng}`)}&travelmode=driving`;
      els.routeResultInfo.classList.remove('hidden', 'is-error');
      els.routeResultInfo.innerHTML = `
        <span>📍 <strong>${escapeHtml(cleanOrigin)} → ${escapeHtml(cleanDest)}</strong>: <strong>${route.distanceKm} km</strong> • ~${escapeHtml(formatDurationVi(route.durationMinutes))} <small>(${escapeHtml(route.sourceLabel)})</small></span>
        <a class="route-info__link" href="${mapsUrl}" target="_blank" rel="noopener noreferrer">Xem bản đồ ↗</a>
      `;
    }

    showToast(`Đã tính ${route.distanceKm} km từ ${cleanOrigin} đến ${cleanDest}`);
  } catch (err) {
    if (els.routeResultInfo) {
      els.routeResultInfo.classList.remove('hidden');
      els.routeResultInfo.classList.add('is-error');
      els.routeResultInfo.textContent = err.message || 'Không thể xác định quãng đường.';
    }
  } finally {
    els.calcRouteBtn.disabled = false;
    els.calcRouteBtn.textContent = 'Tính km';
  }
}

function bindEvents() {
  els.provinceSelect.addEventListener('change', () => {
    const province = state.metadata.provinces.find((p) => p.code === els.provinceSelect.value);
    if (province) {
      setZone(province.zone);
    }
  });

  els.zoneBtn1.addEventListener('click', () => setZone(1));
  els.zoneBtn2.addEventListener('click', () => setZone(2));
  els.refreshBtn.addEventListener('click', () => fetchPrices(true));
  els.jumpPricesBtn?.addEventListener('click', () => setActiveTab('prices'));
  els.mobileLiveSummaryBtn?.addEventListener('click', () => {
    els.resultPanel?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  document.querySelectorAll('[data-tab-target]').forEach((btn) => {
    btn.addEventListener('click', () => setActiveTab(btn.dataset.tabTarget));
  });

  els.vehicleSelect.addEventListener('change', () => {
    const preset = state.metadata.vehicles.find((v) => v.id === els.vehicleSelect.value);
    if (preset) {
      els.consumptionModeSelect.value = 'l_per_100km';
      els.consumptionInput.value = preset.consumptionLPer100Km;
      if (preset.defaultFuelId) {
        state.selectedFuelId = preset.defaultFuelId;
        els.fuelSelect.value = preset.defaultFuelId;
        updateQuickFuelPill();
        renderPriceTable();
      }
    }
    runCalculation();
    savePreferences();
  });

  els.fuelSelect.addEventListener('change', () => {
    state.selectedFuelId = els.fuelSelect.value;
    updateQuickFuelPill();
    renderPriceTable();
    runCalculation();
    savePreferences();
  });

  [
    els.distanceInput,
    els.roundTripInput,
    els.consumptionInput,
    els.consumptionModeSelect,
    els.customPriceInput,
    els.tollInput,
    els.passengersInput
  ].forEach((inputEl) => {
    inputEl.addEventListener('input', () => {
      runCalculation();
      savePreferences();
    });
    inputEl.addEventListener('change', () => {
      runCalculation();
      savePreferences();
    });
  });

  els.saveTripBtn.addEventListener('click', saveCurrentTrip);
  els.shareResultBtn.addEventListener('click', shareCurrentResult);

  els.calcRouteBtn?.addEventListener('click', handleRouteLookup);
  els.swapRouteBtn?.addEventListener('click', () => {
    const tmp = els.originInput.value;
    els.originInput.value = els.destinationInput.value;
    els.destinationInput.value = tmp;
    if (els.originInput.value.trim() && els.destinationInput.value.trim()) {
      handleRouteLookup();
    }
  });
  [els.originInput, els.destinationInput].forEach((inputEl) => {
    inputEl?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        handleRouteLookup();
      }
    });
  });
}

async function detectRuntimeAndMetadata() {
  try {
    const meta = await fetchJsonWithTimeout('/api/metadata', 1500);
    if (meta && Array.isArray(meta.provinces)) {
      state.backendAvailable = true;
      state.metadata = meta;
      if (els.runtimeModeNote) {
        els.runtimeModeNote.textContent = 'Đang chạy cùng máy chủ Node.js • Hỗ trợ PWA';
      }
      return;
    }
  } catch {
    state.backendAvailable = false;
  }

  if (els.runtimeModeNote) {
    els.runtimeModeNote.textContent = 'Ứng dụng web tĩnh (PWA) • Lưu dữ liệu trên thiết bị';
  }
}

async function init() {
  bindEvents();
  setupInstallExperience();
  registerServiceWorker();

  await detectRuntimeAndMetadata();
  renderMetadata();
  restorePreferences();
  setZone(state.zone);
  setActiveTab('calc');

  await Promise.all([fetchPrices(false), fetchTrips()]);
}

init();
