---
description: "Task list for VN Fuel Cost Tracker (001-vn-fuel-cost-app)"
---

# Tasks: Cập nhật giá xăng dầu & Tính chi phí theo km tại Việt Nam

**Input**: Design documents from `/specs/001-vn-fuel-cost-app/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/openapi.yaml

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Initialize `package.json` with Node.js ESM configuration and `start` / `test` scripts
- [x] T002 [P] Create directory layout (`src/data/`, `src/services/`, `public/`, `tests/unit/`, `tests/integration/`, `data/`) and `.gitignore`

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T003 Create Vietnamese metadata (`src/data/vietnam-metadata.js`) with 63 provinces mapped to Zone 1 / Zone 2, vehicle presets, route presets, and verified Petrolimex fallback snapshot
- [x] T004 [P] Implement HTML fuel price parsers (`src/services/fuel-parser.js`) supporting `giaxanghomnay.com` and `webgia.com`

## Phase 3: User Story 1 - Live Vietnam Fuel Price Board (Priority: P1) 🎯 MVP

**Goal**: Hiển thị bảng giá xăng dầu Việt Nam mới nhất phân theo Vùng 1 & Vùng 2 với cơ chế multi-source + cache + fallback.
**Independent Test**: `tests/unit/fuel-parser.test.js` & `GET /api/fuel-prices` in `tests/integration/api.test.js`

- [x] T005 [P] [US1] Write unit tests for HTML parsers and normalization in `tests/unit/fuel-parser.test.js`
- [x] T006 [US1] Implement `src/services/fuel-price-service.js` with live fetch, TTL cache (`data/price-cache.json`), and fallback snapshot
- [x] T007 [US1] Expose `GET /api/fuel-prices` and `GET /api/metadata` in `src/app.js`

## Phase 4: User Story 2 - Fuel Cost per Km Calculator (Priority: P1)

**Goal**: Tính chi phí xăng dầu theo km với `L/100km` hoặc `km/lít`, khứ hồi, cầu đường và chia bình quân theo người.
**Independent Test**: `tests/unit/calculator.test.js` & `POST /api/calculate` in `tests/integration/api.test.js`

- [x] T008 [P] [US2] Write unit tests for calculation formulas and edge cases in `tests/unit/calculator.test.js`
- [x] T009 [US2] Implement `src/services/calculator.js` covering `FuelPriceItem` price resolution, `L/100km` / `km/lít`, round-trip, tolls, per-person split, and vehicle comparison
- [x] T010 [US2] Expose `POST /api/calculate` in `src/app.js`

## Phase 5: User Story 3 - Vehicle Comparison & Trip History (Priority: P2)

**Goal**: So sánh chi phí giữa các loại xe và lưu/xóa lịch sử lộ trình.
**Independent Test**: `GET/POST/DELETE /api/trips` in `tests/integration/api.test.js`

- [x] T011 [P] [US3] Implement JSON persistence store `src/services/trip-store.js`
- [x] T012 [US3] Expose `/api/trips` and `/api/trips/:id` in `src/app.js` and create `src/server.js`
- [x] T013 [US3] Write full HTTP integration tests in `tests/integration/api.test.js`

## Phase 6: Vietnamese Responsive Frontend & Verification

- [x] T014 [P] Build `public/index.html` with Vietnamese fuel price board, province/zone selector, km calculator, vehicle comparison chart, and trip history
- [x] T015 [P] Style responsive UI in `public/styles.css`
- [x] T016 Implement frontend client logic in `public/app.js`
- [x] T017 Run `npm test` and live server verification against `http://localhost:3456`
