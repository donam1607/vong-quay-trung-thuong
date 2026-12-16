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
| Chọn giải | Bấm vào thẻ giải, nhấn **Tab** để sang giải kế hoặc **Shift + Tab** để về giải trước |
| Xóa một lượt | Chọn giải, nhấn **R** hoặc bấm nút mũi tên vòng tròn. Mỗi lần xóa một lượt, từ mới nhất đến cũ nhất |
| Xóa toàn bộ kết quả | Bấm ra nền hoặc nhấn **Esc** để bỏ chọn giải, sau đó nhấn **R** |
| Hoàn tác xóa | **Ctrl + Z** hoặc **⌘ + Z** trước khi quay tiếp, lưu cài đặt hoặc tải lại trang |

## Tổ chức sự kiện

1. Mở cài đặt, chọn khoảng số trong giới hạn 000–999. Mặc định từ 001 đến 250, tính cả hai đầu.
2. Đặt tên và số lượt cho từng hạng giải. Thứ tự từ trên xuống là thứ tự trao giải. Mặc định có 5 giải khuyến khích, 3 giải ba, 2 giải nhì, 1 giải nhất và 1 giải đặc biệt.
3. Chọn thời gian quay 3, 5, 8 hoặc 10 giây và ảnh nền ngang nếu muốn. Nhấn **Lưu cài đặt**.
4. Mỗi lần quay, cả ba ô cuộn và dừng từ trái sang phải. Giải vừa quay vẫn được chọn để bạn kiểm tra kết quả. Nếu giải đã đủ lượt, **Quay tiếp** sẽ chuyển đến giải còn lượt kế tiếp. Bạn cũng có thể chọn trực tiếp bất kỳ giải nào.
5. Trong cài đặt, chọn **Tải kết quả CSV** trước khi kết thúc sự kiện. Khi mở trong Excel, nhập cột *Số trúng* dưới dạng văn bản để giữ số 0 đầu tiên.
6. Lệnh xóa có hiệu lực ngay và giữ nguyên các lựa chọn theo lượt cùng hình nền. Khi một giải đang được chọn đã hết kết quả, nhấn **R** lần nữa sẽ không ảnh hưởng tới các giải khác.

## Chế độ quay

**Ngẫu nhiên** là mặc định. Ứng dụng lấy mẫu đều từ danh sách số hợp lệ bằng Web Crypto. Số đã trúng bị loại khỏi tất cả các lượt sau. Hệ thống ghi nhận số ngay đầu lượt để việc tải lại trang giữa chừng không làm thay đổi kết quả.

**Trình diễn** dùng khi chạy thử hoặc công bố kết quả đã có. Trong **Cơ cấu giải thưởng**, mỗi hàng tương ứng với một lượt của giải đó. Chọn **Ngẫu nhiên** hoặc một chữ số từ 0 đến 9 ở từng cột hàng trăm, hàng chục và đơn vị. Chẳng hạn, chọn **1**, **Ngẫu nhiên**, **9** để thử các số từ 109 đến 199 có tận cùng là 9.

Ứng dụng kiểm tra để mọi lượt còn lại đều có số phù hợp dù bạn chọn giải theo thứ tự nào. Bảng kết quả ghi **Trình diễn** khi có chữ số được chọn sẵn. Tệp CSV phân biệt từng lượt. Để bắt đầu sự kiện ngẫu nhiên, xóa kết quả thử và chọn **Ngẫu nhiên** ở cả ba cột của mọi lượt.

Dữ liệu lưu tại trình duyệt bằng localStorage. Hãy vận hành bằng một thẻ trên một máy, tránh chế độ ẩn danh và đừng xóa dữ liệu trình duyệt trước khi xuất kết quả. Bản chạy trên máy và GitHub Pages lưu riêng. Phím tắt chỉ ẩn giao diện quản lý. Trang tĩnh này không có xác thực hay kiểm toán độc lập.

## Chạy và phát hành

Mở trực tiếp `index.html` trên trình duyệt hiện đại hoặc chạy `npm start` rồi truy cập [127.0.0.1:4173](http://127.0.0.1:4173/). Dùng Node.js 20+ cho `npm test`. Không cần tải gói phụ thuộc. GitHub Pages xuất bản từ thư mục gốc nhánh `main` sau mỗi lần đẩy mã.

Hai phông [Be Vietnam Pro](fonts/LICENSE.txt) và [Playfair Display](fonts/LICENSE-Playfair.txt) dùng giấy phép SIL Open Font License 1.1.
