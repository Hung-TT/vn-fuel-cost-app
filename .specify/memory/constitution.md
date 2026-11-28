# Xăng Việt (VN Fuel Cost Tracker) Constitution

## Core Principles

### I. Live-First Data with Resilient Fallback
Mọi thông tin giá xăng dầu Việt Nam phải ưu tiên lấy từ nguồn công bố thực tế (Petrolimex qua `giaxanghomnay.com` và `webgia.com`), kèm cơ chế cache thông minh và dữ liệu dự phòng (fallback snapshot có gắn nhãn rõ trạng thái `live` / `cached` / `fallback`) để ứng dụng không bao giờ hiển thị màn hình lỗi trống.

### II. Pure Modularity & Zero-Bloat Stack
Backend và logic nghiệp vụ (trình phân tích HTML giá xăng, công cụ tính chi phí theo km, dữ liệu tỉnh/thành theo Vùng 1 & Vùng 2) phải được tách thành các module độc lập, thuần JavaScript ESM (`node:http`, `node:test`), không phụ thuộc thư viện nặng không cần thiết, dễ kiểm thử và dễ bảo trì.

### III. Test-First & Deterministic Calculations (NON-NEGOTIABLE)
Mọi công thức tính chi phí theo km (L/100km, km/L, khứ hồi, cầu đường, chia đầu người, so sánh loại nhiên liệu) và bộ phân tích bảng giá HTML phải có unit test và integration test tự động chạy qua `node --test`, đảm bảo độ chính xác số học (làm tròn VNĐ hợp lý, kiểm tra biên giá trị âm/0).

### IV. Spec-Driven Traceability
Mọi tính năng phát triển đều xuất phát từ đặc tả trong `specs/001-vn-fuel-cost-app/` (`spec.md` → `plan.md` → `tasks.md`), tuân thủ cấu trúc chuẩn của GitHub Spec Kit (`https://github.com/github/spec-kit`).

### V. Vietnamese-First UX & Transparency
Giao diện phải rõ ràng, thân thiện trên cả desktop và mobile bằng tiếng Việt chuẩn mực, hiển thị rõ đơn vị (`VNĐ/lít`, `L/100km`, `km/lít`, `VNĐ/km`), phân biệt Vùng 1 / Vùng 2, nguồn dữ liệu và thời điểm cập nhật.

## Technical Constraints

- **Runtime**: Node.js >= 20 (ESM) cho backend & test runner (`node --test`), Vanilla HTML/CSS/ESM cho frontend.
- **Currency & Locale**: Định dạng tiền tệ `vi-VN` (`VNĐ`), múi giờ `Asia/Ho_Chi_Minh` (`UTC+7`).
- **Port & Local Hosting**: Mặc định chạy tại `http://localhost:3456` (cấu hình được qua biến môi trường `PORT`).

## Governance

Mọi thay đổi kiến trúc hoặc công thức tính giá/chi phí phải cập nhật đồng bộ tài liệu `spec.md`, `plan.md`, `data-model.md`, và vượt qua toàn bộ bộ test trước khi hoàn thành.

**Version**: 1.0.0 | **Ratified**: 2026-11-28 | **Last Amended**: 2026-11-28
