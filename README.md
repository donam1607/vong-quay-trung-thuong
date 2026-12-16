# Vòng quay trúng thưởng

[**Mở vòng quay**](https://donam1607.github.io/vong-quay-trung-thuong/)

Website quay thưởng ba chữ số cho sân khấu, họp mặt và sự kiện. Chạy bằng HTML, CSS và JavaScript thuần, không có máy chủ dữ liệu. Phông chữ, hình nền, hiệu ứng và âm thanh đều ở trong dự án.

## Điều khiển

| Thao tác | Cách thực hiện |
| --- | --- |
| Quay số | Nhấn **Quay ngay** hoặc phím cách |
| Mở và đóng quản lý | **Ctrl + Shift + K** (macOS cũng nhận **⌘ + Shift + K**). Trên điện thoại, nhấn giữ tiêu đề 1,4 giây |
| Đóng mà không lưu | Esc hoặc Hủy |
| Toàn màn hình | Phím **F** hoặc biểu tượng ở góc phải, nếu trình duyệt hỗ trợ |
| Bật hoặc tắt âm thanh | Biểu tượng loa |

## Tổ chức sự kiện

1. Mở cài đặt, chọn khoảng số trong giới hạn 000–999. Mặc định từ 001 đến 250, tính cả hai đầu.
2. Đặt tên và số lượt cho từng hạng giải. Thứ tự từ trên xuống là thứ tự trao giải. Mặc định có 5 giải khuyến khích, 3 giải ba, 2 giải nhì, 1 giải nhất và 1 giải đặc biệt.
3. Chọn thời gian quay 3, 5, 8 hoặc 10 giây và ảnh nền ngang nếu muốn. Nhấn **Lưu cài đặt**.
4. Mỗi lần quay, cả ba ô cuộn và dừng từ trái sang phải. Kết quả hiện dưới đúng hạng giải. Khi đủ số lượng, hệ thống tự chuyển sang giải tiếp theo.
5. Trong cài đặt, chọn **Tải kết quả CSV** trước khi kết thúc sự kiện. Khi mở trong Excel, nhập cột *Số trúng* dưới dạng văn bản để giữ số 0 đầu tiên.
6. Muốn tổ chức đợt mới, chọn **Xóa kết quả**, xác nhận rồi nhấn **Lưu cài đặt**. Thao tác này giữ nguyên hình nền và cơ cấu giải.

## Chế độ quay

**Ngẫu nhiên** là mặc định. Ứng dụng lấy mẫu đều từ danh sách số hợp lệ bằng Web Crypto. Số đã trúng bị loại khỏi tất cả các lượt sau. Hệ thống ghi nhận số ngay đầu lượt để việc tải lại trang giữa chừng không làm thay đổi kết quả.

**Đặt trước** dùng khi chạy thử hoặc công bố kết quả đã có. Có thể chọn độc lập chữ số hàng trăm, chục và đơn vị. Các ô còn lại được chọn ngẫu nhiên trong số các vé hợp lệ. Màn hình hiển thị chế độ đặt trước, đánh dấu kết quả bằng dấu * và ghi chế độ vào CSV. Sau lượt này, ba ô tự trở về ngẫu nhiên.

Dữ liệu lưu tại trình duyệt bằng localStorage. Hãy vận hành bằng một thẻ trên một máy, tránh chế độ ẩn danh và đừng xóa dữ liệu trình duyệt trước khi xuất kết quả. Bản chạy trên máy và GitHub Pages lưu riêng. Phím tắt chỉ ẩn giao diện quản lý. Trang tĩnh này không có xác thực hay kiểm toán độc lập.

## Chạy và phát hành

Mở trực tiếp `index.html` trên trình duyệt hiện đại hoặc chạy `npm start` rồi truy cập [127.0.0.1:4173](http://127.0.0.1:4173/). Dùng Node.js 20+ cho `npm test`. Không cần tải gói phụ thuộc. GitHub Pages xuất bản từ thư mục gốc nhánh `main` sau mỗi lần đẩy mã.

Phông [Be Vietnam Pro](fonts/LICENSE.txt) dùng giấy phép SIL Open Font License 1.1.
