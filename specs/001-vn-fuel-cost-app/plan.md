# Implementation Plan: VN Fuel Cost Tracker

**Branch**: `001-vn-fuel-cost-app` | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-vn-fuel-cost-app/spec.md`

## Summary

Xây dựng ứng dụng web **Xăng Việt** cập nhật giá xăng dầu Việt Nam theo Vùng 1 & Vùng 2 (lấy trực tiếp từ bảng giá Petrolimex qua `giaxanghomnay.com` và `webgia.com` kèm cache & fallback) và công cụ tính chi phí di chuyển theo km (hỗ trợ `L/100km`, `km/lít`, khứ hồi, cầu đường, chia người, so sánh xe và lưu lịch sử chuyến đi).

## Technical Context

**Language/Version**: Node.js 23.5 (ESM), HTML5, CSS3, Vanilla ES Modules (Frontend)
**Primary Dependencies**: Zero external runtime dependencies (sử dụng `node:http`, `node:fs/promises`, `node:path`, `fetch` chuẩn của Node.js, và `node:test` để kiểm thử)
**Storage**: File JSON cục bộ (`data/price-cache.json` cho cache giá xăng, `data/trips.json` cho lịch sử chuyến đi)
**Testing**: `node --test` (unit tests cho parser, calculator, metadata + integration tests cho HTTP API)
**Target Platform**: Web browser (Desktop & Mobile responsive) chạy qua local Node.js server
**Project Type**: Fullstack Web Application (Node.js API + Static SPA Frontend)
**Performance Goals**: `< 20ms` cho phản hồi cache & phép tính chi phí; `< 3s` khi đồng bộ giá trực tuyến
**Constraints**: Hoạt động ổn định kể cả khi mất mạng (fallback snapshot), hỗ trợ tiếng Việt đầy đủ, format tiền tệ `VNĐ`
**Scale/Scope**: 63 tỉnh/thành Việt Nam, >= 6 mặt hàng xăng/dầu, 8+ cấu hình xe mẫu, lịch sử chuyến đi không giới hạn

## Constitution Check

- [x] **I. Live-First Data with Resilient Fallback**: Đa nguồn trực tuyến + cache TTL + fallback snapshot có nhãn rõ ràng.
- [x] **II. Pure Modularity & Zero-Bloat Stack**: Tách `src/services/`, `src/data/`, `src/server.js`, `public/`.
- [x] **III. Test-First & Deterministic Calculations**: `tests/unit/` và `tests/integration/` chạy bằng `node --test`.
- [x] **IV. Spec-Driven Traceability**: Đầy đủ bộ tài liệu Spec-Kit (`constitution.md`, `spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/openapi.yaml`, `tasks.md`).
- [x] **V. Vietnamese-First UX & Transparency**: Giao diện tiếng Việt trực quan, hiển thị nguồn, thời gian cập nhật, vùng giá.

## Project Structure

### Documentation (this feature)

```text
specs/001-vn-fuel-cost-app/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── openapi.yaml
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── data/
│   └── vietnam-metadata.js     # 63 tỉnh/thành (Vùng 1/2), xe mẫu, tuyến đường mẫu, fallback snapshot
├── services/
│   ├── fuel-parser.js          # HTML parser cho giaxanghomnay.com và webgia.com
│   ├── fuel-price-service.js   # Fetch live + cache + fallback orchestration
│   ├── calculator.js           # Công thức tính chi phí xăng dầu theo km & so sánh xe
│   └── trip-store.js           # Lưu/đọc/xóa lịch sử chuyến đi JSON
├── app.js                      # HTTP router & API handlers (testable without binding fixed port)
└── server.js                   # Entrypoint khởi chạy HTTP server

public/
├── index.html                  # Giao diện tiếng Việt responsive
├── styles.css                  # Thiết kế hiện đại, bảng giá & máy tính chi phí
└── app.js                      # Logic tương tác frontend (fetch API, tính tức thì, biểu đồ so sánh)

tests/
├── unit/
│   ├── fuel-parser.test.js     # Test parse HTML giaxanghomnay & webgia
│   └── calculator.test.js      # Test công thức km, L/100km, km/lít, khứ hồi, biên lỗi
└── integration/
    └── api.test.js             # Test toàn bộ HTTP endpoints (/api/fuel-prices, /api/calculate, /api/trips)
```

**Structure Decision**: Single fullstack Node.js project serving both `/api/*` endpoints and static `public/` assets on a single port, enabling zero-CORS friction and instant startup via `npm start`.
