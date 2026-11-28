# Xăng Việt — Cập nhật giá xăng dầu & Tính chi phí theo km

🌐 **Truy cập trực tuyến (PC & Điện thoại):** https://hung-tt.github.io/vn-fuel-cost-app/  
📱 **Hướng dẫn cài trên điện thoại:** [`HUONG_DAN_CAI_TREN_DIEN_THOAI.md`](./HUONG_DAN_CAI_TREN_DIEN_THOAI.md)

Ứng dụng web tra cứu bảng giá bán lẻ xăng dầu Việt Nam (**Vùng 1 & Vùng 2** theo công bố Petrolimex) và tính chi phí di chuyển theo km, tối ưu cho cả **máy tính (Desktop)** và **điện thoại (PWA Mobile)**, được thiết kế theo quy trình **Spec-Driven Development (SDD)** của [GitHub Spec Kit](https://github.com/github/spec-kit).

## Tính năng nổi bật

1. **Cập nhật giá xăng dầu Việt Nam (Vùng 1 & Vùng 2)**:
   - Tự động đồng bộ bảng giá Petrolimex (`giaxanghomnay.com` + nguồn phụ `webgia.com`) qua Node.js backend hoặc GitHub Actions định kỳ (`public/prices.json`).
   - Tra cứu tự động theo **63 tỉnh/thành phố** Việt Nam (tự nhận diện Vùng 1 hoặc Vùng 2).
2. **Tính chi phí xăng dầu theo km**:
   - Hỗ trợ **nhập điểm xuất phát – điểm đến** để tự động tính số km đường bộ (OSRM/OpenStreetMap, kèm ước tính ngoại tuyến cho 63 tỉnh thành & địa danh Việt Nam) và tiền xăng/dầu ngay lập tức.
   - Hỗ trợ cả **L/100km** và **km/lít**, 9 cấu hình xe phổ biến tại Việt Nam (bao gồm xe máy, ô tô, bán tải, xe du lịch 16 chỗ Ford Transit/Solati) hoặc tự nhập.
   - Hỗ trợ **khứ hồi (×2)**, ghi đè đơn giá địa phương, phí cầu đường, chia bình quân theo số người và **chia sẻ kết quả nhanh**.
3. **Tối ưu Desktop & Điện thoại (PWA)**:
   - **Máy tính**: Giao diện dashboard 2 cột hiển thị đồng thời bảng giá, máy tính, biểu đồ so sánh và lịch sử lộ trình.
   - **Điện thoại**: Thanh điều hướng 4 tab dưới cùng vừa tầm ngón tay cái, bàn phím số (`inputmode`), chống zoom tự động trên iOS, hoạt động ngoại tuyến với Service Worker.
   - Xem hướng dẫn cài đặt chi tiết tại: [`HUONG_DAN_CAI_TREN_DIEN_THOAI.md`](./HUONG_DAN_CAI_TREN_DIEN_THOAI.md).

## Cấu trúc dự án

- `public/` — Ứng dụng web PWA độc lập (deploy trực tiếp lên **GitHub Pages**)
- `public/shared/` — Logic dùng chung giữa Node.js backend và trình duyệt (`vietnam-metadata.js`, `calculator.js`)
- `src/` — Máy chủ HTTP Node.js, parser bảng giá Petrolimex, cache & lưu lịch sử JSON
- `.github/workflows/deploy-pages.yml` — Tự động kiểm thử, đồng bộ giá xăng dầu và deploy lên GitHub Pages
- `specs/001-vn-fuel-cost-app/` — Bộ tài liệu đặc tả Spec Kit đầy đủ

## Khởi chạy & Kiểm thử trên máy tính

```bash
npm start
# Mở http://127.0.0.1:3456

npm test
```
