# Hướng dẫn cài đặt & sử dụng Xăng Việt trên điện thoại

Ứng dụng **Xăng Việt** hỗ trợ chuẩn **PWA (Progressive Web App)** — cho phép bạn cài trực tiếp lên màn hình chính của **iPhone (iOS)** và **Android** như một ứng dụng thực thụ, mở toàn màn hình, dùng mượt ngay cả khi mạng yếu/ngoại tuyến và không cần cài qua App Store hay CH Play.

> **Đường dẫn truy cập trực tuyến (GitHub Pages):**
> **https://hung-tt.github.io/vn-fuel-cost-app/**
> *(Hoạt động công khai 24/7 trên cả máy tính và điện thoại).*

---

## 1. Cài đặt trên iPhone / iPad (iOS)

> **Lưu ý quan trọng:** Trên iPhone/iPad, bạn **bắt buộc phải mở link bằng trình duyệt Safari** (không dùng trình duyệt trong Zalo/Facebook hoặc Chrome để thêm ra màn hình chính).

1. Mở **Safari** trên iPhone/iPad và truy cập vào đường dẫn trang web **Xăng Việt**.
2. Chờ trang tải xong bảng giá.
3. Nhấn vào nút **Chia sẻ (Share)** — biểu tượng hình vuông có mũi tên hướng lên ở thanh công cụ phía dưới (hoặc góc trên phải trên iPad).
4. Cuộn xuống trong menu chia sẻ và chọn **Thêm vào MH chính** *(Add to Home Screen)*.
5. Kiểm tra tên hiển thị (**Xăng Việt**) rồi nhấn **Thêm** *(Add)* ở góc trên bên phải.
6. Quay ra màn hình chính, bạn sẽ thấy biểu tượng **Xăng Việt** — nhấn vào để mở như app riêng biệt.

*(Mẹo: Bạn cũng có thể nhấn nút **📲 Cài App** ở góc trên trang web để xem lại hướng dẫn nhanh ngay trong ứng dụng).*

---

## 2. Cài đặt trên điện thoại Android

Hỗ trợ tốt nhất trên **Google Chrome**, **Microsoft Edge** hoặc **Samsung Internet**.

### Cách A — Cài nhanh bằng nút trong ứng dụng
1. Mở **Chrome** trên điện thoại Android và truy cập đường dẫn **Xăng Việt**.
2. Nếu thấy nút **📲 Cài App** ở góc trên bên phải thanh tiêu đề (hoặc banner gợi ý cài đặt ở cuối màn hình), nhấn vào đó.
3. Chọn **Cài đặt** *(Install)* trong hộp thoại xác nhận.

### Cách B — Cài từ menu trình duyệt Chrome
1. Mở link **Xăng Việt** bằng **Chrome**.
2. Nhấn biểu tượng **⋮** (3 chấm dọc) ở góc trên bên phải.
3. Chọn **Cài đặt ứng dụng** *(Install app)* hoặc **Thêm vào màn hình chính** *(Add to Home screen)*.
4. Nhấn **Cài đặt** — sau vài giây biểu tượng **Xăng Việt** sẽ xuất hiện trong ngăn ứng dụng và màn hình chính.

---

## 3. Cài đặt trên Máy tính (Windows / macOS)

1. Mở link **Xăng Việt** bằng **Google Chrome** hoặc **Microsoft Edge**.
2. Nhìn ở phía bên phải thanh địa chỉ URL, nhấn biểu tượng **Cài đặt Xăng Việt** *(hình màn hình có mũi tên xuống)* hoặc nhấn nút **📲 Cài App** trên giao diện.
3. Chọn **Cài đặt** *(Install)* để mở như một cửa sổ ứng dụng độc lập trên Desktop/Taskbar.

---

## 4. Mẹo sử dụng hiệu quả trên điện thoại

- **Điều hướng 4 tab ở thanh dưới cùng**:
  - **Tính tiền**: Nhập quãng đường, chọn xe/định mức, bật khứ hồi ×2, phí cầu đường, chia tiền theo số người.
  - **Bảng giá**: Xem chi tiết giá Petrolimex **Vùng 1 & Vùng 2**; chạm vào 1 dòng xăng/dầu để áp dụng ngay vào máy tính.
  - **So sánh**: So sánh chi phí giữa 9 loại xe phổ biến tại Việt Nam (xe máy số, tay ga, ô tô sedan, SUV, bán tải dầu, xe du lịch 16 chỗ Ford Transit...).
  - **Đã lưu**: Lưu và nạp lại các lộ trình hay đi (dữ liệu được lưu riêng tư ngay trên thiết bị của bạn).
- **Tự nhớ cài đặt**: Tỉnh/thành, Vùng giá, loại xe và định mức tiêu thụ được tự động ghi nhớ cho lần mở tiếp theo.
- **Chia sẻ nhanh qua Zalo / Messenger**: Sau khi tính, nhấn nút **Chia sẻ** để gửi bảng tóm tắt chi phí cho bạn bè đi chung xe.

---

## 5. Dùng qua mạng Wi-Fi nội bộ (tùy chọn khi chạy từ máy tính)

Nếu bạn chạy server Node.js trực tiếp trên máy tính cá nhân và muốn điện thoại cùng mạng Wi-Fi truy cập:

```powershell
$env:HOST="0.0.0.0"
npm start
```

Sau đó mở trình duyệt trên điện thoại và nhập `http://<IP-may-tinh>:3456` (xem IP máy tính bằng lệnh `ipconfig` trên Windows).
