# Data Model: VN Fuel Cost Tracker

## Entities

### 1. `FuelPriceItem`
| Field | Type | Constraints | Description |
| --- | --- | --- | --- |
| `id` | string | unique slug (`ron95-v`, `ron95-iii`, `e5-ron92`, `do-0001s`, `do-005s`, `kerosene`) | Mã chuẩn hóa mặt hàng |
| `name` | string | non-empty | Tên hiển thị tiếng Việt (vd: `Xăng E10 RON 95-III`) |
| `shortName` | string | non-empty | Tên ngắn gọn cho nút chọn |
| `category` | enum | `gasoline` \| `diesel` \| `kerosene` | Nhóm nhiên liệu |
| `zone1Price` | number | integer > 0 (VNĐ/lít) | Giá Vùng 1 |
| `zone2Price` | number | integer > 0 (VNĐ/lít) | Giá Vùng 2 |
| `changeCurrent` | number | integer (có thể âm/0/dương) | Mức tăng/giảm kỳ hiện tại |
| `changePrevious` | number | integer | Mức tăng/giảm kỳ trước |

### 2. `FuelPriceSnapshot`
| Field | Type | Constraints | Description |
| --- | --- | --- | --- |
| `source` | string | non-empty | Tên nguồn dữ liệu (`giaxanghomnay.com`, `webgia.com`, `fallback-snapshot`) |
| `status` | enum | `live` \| `cached` \| `fallback` | Trạng thái độ tươi dữ liệu |
| `effectiveLabel` | string | non-empty | Mô tả kỳ điều hành |
| `fetchedAt` | string | ISO-8601 timestamp | Thời điểm lấy dữ liệu |
| `items` | `FuelPriceItem[]` | length >= 5 | Danh sách mặt hàng |

### 3. `ProvinceZone`
| Field | Type | Constraints | Description |
| --- | --- | --- | --- |
| `code` | string | unique slug | Mã tỉnh/thành |
| `name` | string | non-empty | Tên tỉnh/thành (63 tỉnh/thành Việt Nam) |
| `zone` | number | `1` \| `2` | Vùng áp dụng giá Petrolimex |

### 4. `VehiclePreset`
| Field | Type | Constraints | Description |
| --- | --- | --- | --- |
| `id` | string | unique slug | Mã nhóm phương tiện |
| `name` | string | non-empty | Tên phương tiện |
| `type` | enum | `motorbike` \| `car` \| `truck` | Loại xe |
| `defaultFuelId` | string | refs `FuelPriceItem.id` | Nhiên liệu khuyến nghị |
| `consumptionLPer100Km` | number | > 0 | Định mức tiêu thụ mặc định (L/100km) |

### 5. `TripRecord`
| Field | Type | Constraints | Description |
| --- | --- | --- | --- |
| `id` | string | UUID/timestamp id | Định danh lịch sử |
| `label` | string | non-empty | Tên chuyến đi (vd: `Hà Nội - Hải Phòng`) |
| `createdAt` | string | ISO-8601 | Thời điểm lưu |
| `input` | `TripCalculationInput` | validated | Tham số đầu vào |
| `result` | `TripCalculationResult` | computed | Kết quả tính chi phí |
