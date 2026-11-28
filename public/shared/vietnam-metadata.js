/**
 * Static reference metadata for Vietnam retail fuel zones, vehicle presets,
 * common domestic routes, and verified fallback Petrolimex pricing.
 * Shared by both the Node.js backend and the standalone PWA frontend.
 */

export const PROVINCE_ZONES = [
  { code: 'hanoi', name: 'Hà Nội', zone: 1 },
  { code: 'hcm', name: 'TP. Hồ Chí Minh', zone: 1 },
  { code: 'haiphong', name: 'Hải Phòng', zone: 1 },
  { code: 'danang', name: 'Đà Nẵng', zone: 1 },
  { code: 'cantho', name: 'Cần Thơ', zone: 1 },
  { code: 'quangninh', name: 'Quảng Ninh', zone: 1 },
  { code: 'haiduong', name: 'Hải Dương', zone: 1 },
  { code: 'hungyen', name: 'Hưng Yên', zone: 1 },
  { code: 'hanam', name: 'Hà Nam', zone: 1 },
  { code: 'namdinh', name: 'Nam Định', zone: 1 },
  { code: 'ninhbinh', name: 'Ninh Bình', zone: 1 },
  { code: 'thaibinh', name: 'Thái Bình', zone: 1 },
  { code: 'bacninh', name: 'Bắc Ninh', zone: 2 },
  { code: 'bacgiang', name: 'Bắc Giang', zone: 2 },
  { code: 'vinhphuc', name: 'Vĩnh Phúc', zone: 2 },
  { code: 'phutho', name: 'Phú Thọ', zone: 2 },
  { code: 'thainguyen', name: 'Thái Nguyên', zone: 2 },
  { code: 'hoabinh', name: 'Hòa Bình', zone: 2 },
  { code: 'tuyenquang', name: 'Tuyên Quang', zone: 2 },
  { code: 'backan', name: 'Bắc Kạn', zone: 2 },
  { code: 'langson', name: 'Lạng Sơn', zone: 2 },
  { code: 'caobang', name: 'Cao Bằng', zone: 2 },
  { code: 'hagiang', name: 'Hà Giang', zone: 2 },
  { code: 'laocai', name: 'Lào Cai', zone: 2 },
  { code: 'yenbai', name: 'Yên Bái', zone: 2 },
  { code: 'sonla', name: 'Sơn La', zone: 2 },
  { code: 'dienbien', name: 'Điện Biên', zone: 2 },
  { code: 'laichau', name: 'Lai Châu', zone: 2 },
  { code: 'thanhhoa', name: 'Thanh Hóa', zone: 2 },
  { code: 'nghean', name: 'Nghệ An', zone: 2 },
  { code: 'hatinh', name: 'Hà Tĩnh', zone: 2 },
  { code: 'quangbinh', name: 'Quảng Bình', zone: 2 },
  { code: 'quangtri', name: 'Quảng Trị', zone: 2 },
  { code: 'thuathienhue', name: 'Thừa Thiên Huế', zone: 2 },
  { code: 'quangnam', name: 'Quảng Nam', zone: 2 },
  { code: 'quangngai', name: 'Quảng Ngãi', zone: 1 },
  { code: 'binhdinh', name: 'Bình Định', zone: 2 },
  { code: 'phuyen', name: 'Phú Yên', zone: 2 },
  { code: 'khanhhoa', name: 'Khánh Hòa', zone: 2 },
  { code: 'ninhthuan', name: 'Ninh Thuận', zone: 2 },
  { code: 'binhthuan', name: 'Bình Thuận', zone: 2 },
  { code: 'kontum', name: 'Kon Tum', zone: 2 },
  { code: 'gialai', name: 'Gia Lai', zone: 2 },
  { code: 'daklak', name: 'Đắk Lắk', zone: 2 },
  { code: 'daknong', name: 'Đắk Nông', zone: 2 },
  { code: 'lamdong', name: 'Lâm Đồng', zone: 2 },
  { code: 'binhphuoc', name: 'Bình Phước', zone: 2 },
  { code: 'binhduong', name: 'Bình Dương', zone: 1 },
  { code: 'dongnai', name: 'Đồng Nai', zone: 1 },
  { code: 'tayninh', name: 'Tây Ninh', zone: 1 },
  { code: 'baria', name: 'Bà Rịa - Vũng Tàu', zone: 1 },
  { code: 'longan', name: 'Long An', zone: 1 },
  { code: 'tiengiang', name: 'Tiền Giang', zone: 1 },
  { code: 'bentre', name: 'Bến Tre', zone: 1 },
  { code: 'travinh', name: 'Trà Vinh', zone: 1 },
  { code: 'vinhlong', name: 'Vĩnh Long', zone: 1 },
  { code: 'dongthap', name: 'Đồng Tháp', zone: 2 },
  { code: 'angiang', name: 'An Giang', zone: 2 },
  { code: 'kiengiang', name: 'Kiên Giang', zone: 2 },
  { code: 'haugiang', name: 'Hậu Giang', zone: 2 },
  { code: 'soctrang', name: 'Sóc Trăng', zone: 2 },
  { code: 'baclieu', name: 'Bạc Liêu', zone: 2 },
  { code: 'camau', name: 'Cà Mau', zone: 2 }
];

export const VEHICLE_PRESETS = [
  {
    id: 'xe-may-so',
    name: 'Xe máy số (Wave, Sirius, Future)',
    type: 'motorbike',
    defaultFuelId: 'e5-ron92',
    consumptionLPer100Km: 1.7,
    note: 'Tiết kiệm nhất cho đi làm hàng ngày'
  },
  {
    id: 'xe-tay-ga',
    name: 'Xe tay ga (Vision, Lead, Air Blade, SH)',
    type: 'motorbike',
    defaultFuelId: 'ron95-iii',
    consumptionLPer100Km: 2.2,
    note: 'Phổ biến trong đô thị'
  },
  {
    id: 'xe-con-tay',
    name: 'Xe côn tay (Winner X, Exciter)',
    type: 'motorbike',
    defaultFuelId: 'ron95-iii',
    consumptionLPer100Km: 2.0,
    note: 'Đi phố và đường trường linh hoạt'
  },
  {
    id: 'oto-hang-a',
    name: 'Ô tô hạng A (i10, Morning, Wigo)',
    type: 'car',
    defaultFuelId: 'ron95-iii',
    consumptionLPer100Km: 5.5,
    note: 'Xe đô thị cỡ nhỏ'
  },
  {
    id: 'oto-sedan',
    name: 'Ô tô Sedan B/C (Vios, Accent, City, Mazda3)',
    type: 'car',
    defaultFuelId: 'ron95-iii',
    consumptionLPer100Km: 6.3,
    note: 'Định mức hỗn hợp đường trường + phố'
  },
  {
    id: 'oto-suv',
    name: 'Ô tô SUV / CUV (CX-5, CR-V, Tucson)',
    type: 'car',
    defaultFuelId: 'ron95-iii',
    consumptionLPer100Km: 8.2,
    note: 'Xe gia đình 5-7 chỗ chạy xăng'
  },
  {
    id: 'ban-tai-diesel',
    name: 'Bán tải / SUV Dầu (Ranger, Everest, Fortuner)',
    type: 'car',
    defaultFuelId: 'do-005s',
    consumptionLPer100Km: 8.5,
    note: 'Động cơ dầu Diesel tiết kiệm đường dài'
  },
  {
    id: 'xe-du-lich-16',
    name: 'Xe du lịch 16 chỗ (Ford Transit, Hyundai Solati)',
    type: 'van',
    defaultFuelId: 'do-005s',
    consumptionLPer100Km: 9.5,
    note: 'Xe chở khách 16 chỗ chạy dầu Diesel'
  },
  {
    id: 'xe-tai-nhe',
    name: 'Xe tải nhẹ / Van giao hàng',
    type: 'truck',
    defaultFuelId: 'do-005s',
    consumptionLPer100Km: 10.5,
    note: 'Vận chuyển hàng hóa'
  }
];

export const ROUTE_PRESETS = [
  { id: 'noi-thanh', label: 'Đi làm nội thành (15 km)', distanceKm: 15, roundTrip: true },
  { id: 'hn-hp', label: 'Hà Nội – Hải Phòng (120 km)', distanceKm: 120, roundTrip: false },
  { id: 'hn-hl', label: 'Hà Nội – Hạ Long (160 km)', distanceKm: 160, roundTrip: false },
  { id: 'hcm-vt', label: 'TP.HCM – Vũng Tàu (100 km)', distanceKm: 100, roundTrip: false },
  { id: 'hcm-ct', label: 'TP.HCM – Cần Thơ (170 km)', distanceKm: 170, roundTrip: false },
  { id: 'hcm-dl', label: 'TP.HCM – Đà Lạt (310 km)', distanceKm: 310, roundTrip: false },
  { id: 'dn-hue', label: 'Đà Nẵng – Huế (95 km)', distanceKm: 95, roundTrip: false }
];

export const FALLBACK_PRICE_SNAPSHOT = {
  source: 'Petrolimex (Dữ liệu tham chiếu 26/11/2026)',
  status: 'fallback',
  effectiveLabel: 'Kỳ điều hành 15:00 ngày 26/11/2026',
  fetchedAt: '2026-11-26T08:00:00.000Z',
  items: [
    {
      id: 'ron95-v',
      name: 'Xăng E10 RON 95-V',
      shortName: 'RON 95-V',
      category: 'gasoline',
      unit: 'VNĐ/lít',
      zone1Price: 21050,
      zone2Price: 21470,
      changeCurrent: 0,
      changePrevious: -50
    },
    {
      id: 'ron95-iii',
      name: 'Xăng E10 RON 95-III',
      shortName: 'RON 95-III',
      category: 'gasoline',
      unit: 'VNĐ/lít',
      zone1Price: 19050,
      zone2Price: 19430,
      changeCurrent: 0,
      changePrevious: -50
    },
    {
      id: 'e5-ron92',
      name: 'Xăng E5 RON 92-II',
      shortName: 'E5 RON 92',
      category: 'gasoline',
      unit: 'VNĐ/lít',
      zone1Price: 18390,
      zone2Price: 18750,
      changeCurrent: 0,
      changePrevious: -180
    },
    {
      id: 'do-0001s',
      name: 'Dầu DO 0,001S-V',
      shortName: 'DO 0,001S',
      category: 'diesel',
      unit: 'VNĐ/lít',
      zone1Price: 27060,
      zone2Price: 27600,
      changeCurrent: 0,
      changePrevious: 0
    },
    {
      id: 'do-005s',
      name: 'Dầu DO 0,05S-II',
      shortName: 'DO 0,05S',
      category: 'diesel',
      unit: 'VNĐ/lít',
      zone1Price: 24960,
      zone2Price: 25450,
      changeCurrent: 0,
      changePrevious: 0
    },
    {
      id: 'kerosene',
      name: 'Dầu hỏa 2-K',
      shortName: 'Dầu hỏa',
      category: 'kerosene',
      unit: 'VNĐ/lít',
      zone1Price: 24290,
      zone2Price: 24770,
      changeCurrent: 0,
      changePrevious: -1560
    }
  ]
};
