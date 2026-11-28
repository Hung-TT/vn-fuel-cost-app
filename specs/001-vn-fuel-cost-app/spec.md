# Feature Specification: Cập nhật giá xăng dầu & Tính chi phí theo km tại Việt Nam

**Feature Branch**: `001-vn-fuel-cost-app`

**Created**: 2026-11-28

**Status**: Approved

**Input**: User description: "xây dựng một app cập nhật thông tin giá xăng dầu, tính chi phí xăng dầu theo km tại Việt Nam"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Xem bảng giá xăng dầu Việt Nam mới nhất theo Vùng 1 & Vùng 2 (Priority: P1)

Người dùng mở ứng dụng để xem ngay giá bán lẻ xăng dầu hiện hành tại Việt Nam (Xăng E5 RON 92-II, Xăng E10 RON 95-III, Xăng E10 RON 95-V, Dầu DO 0,05S-II, Dầu DO 0,001S-V, Dầu hỏa 2-K) phân theo Vùng 1 và Vùng 2, mức tăng/giảm so với kỳ trước, và có thể bấm nút cập nhật lại bất kỳ lúc nào.

**Why this priority**: Giá xăng dầu là dữ liệu đầu vào cốt lõi của toàn bộ ứng dụng và là nhu cầu tra cứu hàng ngày của người dùng.

**Independent Test**: Mở ứng dụng hoặc gọi `GET /api/fuel-prices`, kiểm tra bảng giá hiển thị đầy đủ các mặt hàng Petrolimex/Việt Nam với giá Vùng 1, Vùng 2, nguồn dữ liệu và nút "Cập nhật giá".

**Acceptance Scenarios**:

1. **Given** người dùng truy cập trang chủ, **When** hệ thống tải bảng giá, **Then** hiển thị danh sách đầy đủ các loại xăng/dầu kèm giá Vùng 1, Vùng 2 (VNĐ/lít), chênh lệch tăng/giảm và trạng thái nguồn dữ liệu (`Trực tuyến` / `Bộ nhớ đệm` / `Dự phòng`).
2. **Given** người dùng chọn Tỉnh/Thành phố (ví dụ: Hà Nội, TP.HCM, hoặc Lào Cai, Đắk Lắk), **When** hệ thống tra cứu vùng áp dụng, **Then** tự động chọn đúng Vùng 1 hoặc Vùng 2 và áp dụng đơn giá tương ứng vào bộ tính chi phí.
3. **Given** người dùng nhấn "Cập nhật ngay", **When** backend lấy dữ liệu mới từ nguồn trực tuyến, **Then** giá và thời gian cập nhật được làm mới không cần tải lại trang.

---

### User Story 2 - Tính chi phí xăng dầu theo quãng đường (km) (Priority: P1)

Người dùng nhập quãng đường di chuyển (km), chọn loại xe phổ biến tại Việt Nam (hoặc tự nhập mức tiêu thụ theo `L/100km` hoặc `km/lít`), chọn loại xăng/dầu, tùy chọn khứ hồi và chia tiền theo số người để biết ngay tổng chi phí, chi phí/km và lượng nhiên liệu tiêu thụ.

**Why this priority**: Đây là tính năng giải quyết trực tiếp bài toán tính chi phí di chuyển theo km của người dùng.

**Independent Test**: Nhập `100 km`, chọn `Xăng E10 RON 95-III` giá `19.050 đ/lít`, mức tiêu thụ `6 L/100km`, kiểm tra kết quả trả về đúng `6.00 lít`, `114.300 VNĐ`, `1.143 VNĐ/km`.

**Acceptance Scenarios**:

1. **Given** người dùng nhập quãng đường hợp lệ (> 0 km) và mức tiêu thụ nhiên liệu, **When** thay đổi bất kỳ thông số nào, **Then** kết quả tổng chi phí (VNĐ), lượng nhiên liệu (lít), chi phí trung bình mỗi km (VNĐ/km) cập nhật tức thì.
2. **Given** người dùng bật chế độ **Khứ hồi (x2)**, **When** tính toán, **Then** tổng quãng đường nhân đôi và tổng chi phí phản ánh đúng cả chiều đi và chiều về.
3. **Given** người dùng nhập thêm **Phí cầu đường / phụ phí** và **Số người đi cùng**, **When** tính toán, **Then** hệ thống hiển thị Tổng chi phí chuyến đi và Chi phí chia bình quân mỗi người.

---

### User Story 3 - So sánh phương tiện & Lưu lịch sử chuyến đi (Priority: P2)

Người dùng có thể so sánh nhanh chi phí cùng một quãng đường giữa các phương tiện phổ biến (xe máy số, tay ga, sedan, SUV, bán tải dầu) và lưu lại các lộ trình đã tính để tra cứu hoặc tính lại nhanh chóng.

**Why this priority**: Tăng giá trị thực tế cho người hay di chuyển công tác, phượt, hoặc chạy xe dịch vụ.

**Independent Test**: Sau khi tính một chuyến đi, nhấn "Lưu lộ trình", tải lại trang và xác nhận lộ trình vẫn còn trong danh sách lịch sử và có thể xóa hoặc nạp lại vào máy tính.

**Acceptance Scenarios**:

1. **Given** người dùng đang xem kết quả tính toán cho quãng đường N km, **When** xem bảng so sánh phương tiện, **Then** thấy chi phí ước tính của từng nhóm xe phổ biến cho cùng quãng đường đó.
2. **Given** người dùng nhấn "Lưu lộ trình", **When** chuyến đi được lưu vào lịch sử, **Then** người dùng có thể xem lại, áp dụng lại hoặc xóa lộ trình đó.

### Edge Cases

- Quãng đường <= 0 hoặc không phải số: hiển thị thông báo lỗi tiếng Việt rõ ràng, không trả về `NaN` hoặc `Infinity`.
- Định mức tiêu thụ <= 0 (ví dụ `0 km/lít`): chặn chia cho 0 và báo lỗi hợp lệ.
- Nguồn web bên ngoài mất kết nối hoặc thay đổi HTML: tự động chuyển sang nguồn phụ (`webgia.com`) → cache gần nhất → snapshot chuẩn Petrolimex mới nhất, kèm cảnh báo nhẹ trên UI để người dùng biết đang dùng dữ liệu dự phòng hoặc nhập giá thủ công.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Hệ thống MUST lấy và chuẩn hóa bảng giá bán lẻ xăng dầu Việt Nam (Vùng 1, Vùng 2, mức biến động, ngày hiệu lực) từ nhiều nguồn với thứ tự ưu tiên: nguồn chính (`giaxanghomnay.com`) → nguồn phụ (`webgia.com`) → cache trong bộ nhớ/tệp → snapshot dự phòng.
- **FR-002**: Hệ thống MUST hỗ trợ ánh xạ 63 tỉnh/thành phố Việt Nam sang Vùng 1 hoặc Vùng 2 theo phân vùng phổ biến của Petrolimex.
- **FR-003**: Hệ thống MUST tính chính xác chi phí nhiên liệu theo cả hai đơn vị định mức: `L/100km` và `km/lít`, hỗ trợ hệ số khứ hồi, phụ phí cầu đường và chia bình quân theo số người.
- **FR-004**: Hệ thống MUST cho phép người dùng ghi đè đơn giá xăng/dầu thủ công nếu trạm xăng địa phương có giá khác.
- **FR-005**: Hệ thống MUST cung cấp API JSON (`/api/fuel-prices`, `/api/calculate`, `/api/trips`) và giao diện web responsive chạy trực tiếp trên trình duyệt.

### Key Entities

- **FuelPriceItem**: `id`, `name`, `unit`, `zone1Price`, `zone2Price`, `changeCurrent`, `changePrevious`, `category` (`gasoline` | `diesel` | `kerosene`).
- **FuelPriceSnapshot**: `source`, `status` (`live` | `cached` | `fallback`), `effectiveDate`, `fetchedAt`, `items[]`.
- **VehiclePreset**: `id`, `name`, `category`, `defaultFuelId`, `consumptionLPer100Km`, `note`.
- **TripCalculationInput & Result**: `distanceKm`, `roundTrip`, `consumptionValue`, `consumptionMode` (`l_per_100km` | `km_per_liter`), `fuelId`, `zone`, `customPriceVnd`, `tollFeeVnd`, `passengers`, `totalDistanceKm`, `litersNeeded`, `fuelCostVnd`, `totalCostVnd`, `costPerKmVnd`, `costPerPersonVnd`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: API `/api/fuel-prices` trả về đầy đủ >= 5 mặt hàng xăng dầu Việt Nam hợp lệ trong < 3 giây (và < 20ms khi dùng cache).
- **SC-002**: Công thức tính chi phí xăng dầu đạt độ chính xác 100% trên toàn bộ unit tests bao phủ cả hai chế độ `L/100km` và `km/lít`, khứ hồi, phụ phí và các trường hợp biên.
- **SC-003**: Người dùng có thể tra cứu giá và hoàn tất một phép tính chi phí theo km trong tối đa 3 thao tác trên giao diện.

## Assumptions

- Danh sách 63 tỉnh/thành phân theo Vùng 1 và Vùng 2 bám theo bảng phân vùng giá bán lẻ Petrolimex thông dụng; người dùng luôn có thể chuyển đổi thủ công giữa Vùng 1 và Vùng 2.
- Dữ liệu lịch sử chuyến đi lưu cục bộ tại tệp JSON phía server (`data/trips.json`) và đồng bộ tức thì trên UI mà không cần đăng nhập tài khoản.
