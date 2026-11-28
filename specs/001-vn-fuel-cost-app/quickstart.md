# Quickstart: Xăng Việt (VN Fuel Cost Tracker)

## Chạy ứng dụng

```bash
cd vn-fuel-cost-app
npm start
```

Mở trình duyệt tại: `http://localhost:3456`

## Chạy kiểm thử tự động

```bash
npm test
```

## Kiểm tra API nhanh

- `GET http://localhost:3456/api/fuel-prices` — Lấy bảng giá xăng dầu mới nhất
- `GET http://localhost:3456/api/fuel-prices?refresh=1` — Cập nhật lại trực tiếp từ nguồn trực tuyến
- `POST http://localhost:3456/api/calculate` — Tính chi phí theo km
