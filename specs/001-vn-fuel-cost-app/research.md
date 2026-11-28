# Technical Research: Giá xăng dầu Việt Nam & Kiến trúc ứng dụng

## 1. Nguồn dữ liệu giá xăng dầu trực tuyến tại Việt Nam

Qua khảo sát và kiểm thử thực tế ngày 2026-11-28:
- **`https://giaxanghomnay.com/`**: Trả về HTTP 200, có bảng `<table class="table-petro ...">` hiển thị rõ 5 cột (`Xăng/dầu`, `Tăng giảm`, `Tăng giảm kỳ trước*`, `Giá vùng 1`, `Giá vùng 2`) theo chuẩn Petrolimex. Đây là nguồn chính lý tưởng vì có cả mức chênh lệch kỳ trước và kỳ hiện tại.
- **`https://webgia.com/gia-xang-dau/petrolimex/`**: Trả về HTTP 200, có bảng `<table class="table table-radius table-hover">` với 3 cột (`Sản phẩm`, `Vùng 1`, `Vùng 2`), gồm: Xăng E10 RON 95 mức 5, Xăng E10 RON 95 mức 3, Xăng E5 RON 92 mức 2, Dầu DO 0,001S mức 5, Dầu DO 0,05S mức 2, Dầu hỏa 2-K. Đây là nguồn dự phòng trực tuyến (secondary live scraper) rất ổn định.
- **Chiến lược chống lỗi (Resilience)**:
  1. Cache trong bộ nhớ + file `data/price-cache.json` (TTL mặc định 30 phút; làm mới cưỡng bức khi người dùng bấm `?refresh=1`).
  2. Thử nguồn 1 (`giaxanghomnay.com`) với timeout 8 giây. Nếu lỗi hoặc thiếu mặt hàng cốt lõi, tự động thử nguồn 2 (`webgia.com`).
  3. Nếu cả 2 nguồn mạng đều lỗi (offline/sandbox), trả về cache gần nhất (`status: "cached"`) hoặc snapshot tham chiếu đã xác thực (`status: "fallback"`).

## 2. Quy tắc phân vùng Vùng 1 & Vùng 2 tại Việt Nam

Theo quy định niêm yết của Petrolimex:
- **Vùng 1**: Các tỉnh/thành phố có cảng biển, kho đầu mối hoặc nằm gần kho đầu mối (Hà Nội, TP. Hồ Chí Minh, Hải Phòng, Đà Nẵng, Cần Thơ, Quảng Ninh, Thanh Hóa, Nghệ An, Khánh Hòa, Bà Rịa - Vũng Tàu, Bình Dương, Đồng Nai, Long An, v.v.).
- **Vùng 2**: Các tỉnh miền núi, vùng sâu vùng xa hoặc xa kho đầu mối (Hà Giang, Cao Bằng, Lào Cai, Lai Châu, Điện Biên, Sơn La, Yên Bái, Bắc Kạn, Tuyên Quang, Lạng Sơn, Kon Tum, Gia Lai, Đắk Lắk, Đắk Nông, Lâm Đồng, Cà Mau, v.v.) — giá cao hơn Vùng 1 tối đa ~2%.

## 3. Công thức tính chi phí nhiên liệu theo km

- Tổng quãng đường: `totalDistanceKm = roundTrip ? distanceKm * 2 : distanceKm`
- Lượng nhiên liệu tiêu thụ (lít):
  - Nếu đơn vị là `L/100km`: `litersNeeded = (totalDistanceKm * consumptionValue) / 100`
  - Nếu đơn vị là `km/lít`: `litersNeeded = totalDistanceKm / consumptionValue`
- Tiền xăng/dầu: `fuelCostVnd = Math.round(litersNeeded * unitPriceVnd)`
- Tổng chi phí: `totalCostVnd = fuelCostVnd + tollFeeVnd`
- Chi phí mỗi km (chỉ nhiên liệu): `fuelCostPerKmVnd = Math.round(fuelCostVnd / totalDistanceKm)`
- Tổng chi phí mỗi km (bao gồm cầu đường): `totalCostPerKmVnd = Math.round(totalCostVnd / totalDistanceKm)`
- Chi phí mỗi người: `costPerPersonVnd = Math.round(totalCostVnd / passengers)`
