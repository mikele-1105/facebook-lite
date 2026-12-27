# Kiểm thử Facebook Lite 0.1.0

**Bản thử nghiệm chưa chứng minh đạt các mục tiêu giảm tài nguyên.** Trong kịch bản 500 bài giả lập, Chrome bỏ qua phần hiển thị của 489 bài ở xa và 4 mục bị lọc. Thời gian luồng chính bận khi cuộn cao hơn mẫu gốc. Ẩn nội dung không giải phóng DOM hay dữ liệu React.

## Môi trường

- macOS trên Apple Silicon, Chromium 161.0.8219.4 không giao diện, cửa sổ 1440 × 900 cho bài cuộn. Không giả lập CPU yếu.
- Cùng một file `facebook-lite.user.js`, SHA-256 `2818299ba7295036557f064e6a94e25d4755ecc4a63080a9e0557eb92ea00140`. Các file JSON lưu dấu kiểm tra này.
- Các file JSON và ảnh minh họa lấy từ trang giả lập trong `test/`. Playwright hoặc Chrome DevTools Protocol nạp script vào tài liệu. Không sử dụng tài khoản, cookie hoặc dữ liệu Facebook trong bộ kiểm thử tự động của repo.
- Chạy `npm ci` và cài các trình duyệt như [hướng dẫn](README.md#phát-triển). `npm test` chạy bảy kiểm thử đơn vị. `npm run smoke` kiểm tra luồng sử dụng và hồi quy trên Chromium và Firefox. Chưa xác minh riêng việc chèn script trong mỗi tổ hợp trình quản lý và trình duyệt.

## Cuộn qua 100, 300 và 500 bài

Chạy `npm run benchmark`. [Dữ liệu gốc](evidence/benchmark.json) gồm một lượt không bật script và một lượt bật script. Thêm bài đến mỗi mốc, chờ ổn định, cuộn 580 px mỗi khung hình từ vị trí trước đó đến cuối, sau đó đo hai giây không tương tác. Mỗi hàng ghi riêng chặng vừa cuộn. Khoảng cách và số khung hình có thể khác do bố cục. Cột DOM đếm phần tử tài liệu, không tính bên trong shadow root.

| Mốc | Cấu hình | DOM | Bài được vẽ ở cuối | Thời gian luồng chính bận khi cuộn | Heap JS sau GC |
| --- | --- | ---: | ---: | ---: | ---: |
| 100 | Gốc | 5.644 | 100 | 86 ms | 0,96 MiB |
| 100 | Lite | 5.646 | 7 | 84 ms | 1,16 MiB |
| 300 | Gốc | 15.890 | 300 | 142 ms | 0,99 MiB |
| 300 | Lite | 15.892 | 7 | 192 ms | 1,24 MiB |
| 500 | Gốc | 26.167 | 500 | 252 ms | 1,08 MiB |
| 500 | Lite | 26.169 | 7 | 295 ms | 1,24 MiB |

Số bài được vẽ là ước tính dựa trên số mục không bị ẩn và không bị `content-visibility` bỏ qua ở lần kiểm tra cuối chặng. Đây không phải số bài đồng thời nằm trong màn hình. Ở chặng cuối, bản gốc ghi 116 khoảng giữa các khung, Lite ghi 128. Cả hai không ghi nhận long task hoặc khoảng giữa các khung trên 33,4 ms trong bài cuộn giả lập. Phép đo này không đếm trực tiếp khung hình video bị rớt.

## Kiểm tra tăng bộ nhớ

Chạy `npm run recycle`. Thay toàn bộ 100 bài giả lập sáu lần liên tiếp trong cùng một trang, cuộn và ép thu gom rác mỗi vòng. [Dữ liệu sáu vòng](evidence/recycle.json) cho thấy số node và listener của Lite ổn định ở 7.963 và 33 từ vòng hai đến vòng sáu. Heap JS sau thu gom dao động từ khoảng 1,94 đến 2,10 MiB trong các vòng đó. Số node từ DevTools bao gồm cả node văn bản và thành phần ngoài cây DOM chính. Kết quả ngắn hạn không loại trừ rò rỉ khi dùng Facebook thực tế lâu hơn.

## Chạy nền

Chạy `npm run background`. Hai tab Chromium dùng cùng nội dung 100 bài, giữ bản nháp chat giả và vị trí cuộn, sau đó đưa tab trống lên trước. Mỗi phút kiểm tra `document.hidden`, trạng thái module nền, sự tồn tại của cửa sổ chat và các bộ đếm DevTools. Theo dõi sự kiện thay đổi trạng thái hiển thị trong suốt lượt chạy. Khi quay lại kiểm tra vị trí cuộn và bản nháp. Thử nhanh bằng `SECONDS_IDLE=5 npm run background`.

[Kết quả 30 phút](evidence/idle.json) gồm 31 lần đo từ giây 0 đến giây 1.800. Cả hai tab đều ẩn liên tục. Lite vào chế độ nền và thoát chế độ này khi mở lại. Hai tab giữ nguyên bản nháp chat và vị trí cuộn. Chênh lệch bộ đếm `TaskDuration` từ đầu đến cuối là 113,3 ms ở bản gốc và 106,2 ms ở Lite. Tải nền rất thấp, bao gồm cả chi phí lấy mẫu, nên chưa thể suy ra mức giảm CPU khi dùng Facebook.

## Mục tiêu và cách diễn giải

| Mục tiêu | Đánh giá |
| --- | --- |
| RAM giảm 20% | Chưa đo tổng RAM. Heap JS sau GC của Lite cao hơn mẫu gốc. |
| CPU khi không thao tác giảm 30% | Chưa chứng minh. Mỗi cửa sổ đo chỉ dài hai giây và tải của trang giả lập rất thấp. |
| CPU chạy nền giảm 40% | Chưa đo CPU toàn tiến trình. Trang mẫu không tái hiện WebSocket, timer hoặc tải Messenger thật. |
| DOM giảm 30% | Không đạt trong bài giả lập. Giữ lại DOM giúp bảo toàn React và bản nháp. |
| Dung lượng mạng giảm 20% | Chưa chứng minh. Trang giả lập không tải tài nguyên ngoài. |
| CPU khi cuộn giảm 20% | Chưa chứng minh. Thời gian luồng chính bận ở hai chặng sau tăng. |

## Kiểm tra riêng trên Facebook thật

Trên Chrome đã đăng nhập, bản Lite hiển thị bảng tin một cột 680 px ở giữa, nhận diện được Stories, hai thanh bên và khung tạo bài. Các nút Messenger và thông báo vẫn hiện. Facebook đã tự tái sử dụng vùng chứa bài trong giao diện này, vì vậy Lite để Facebook quản lý các vùng đó.

Lượt cuộn cuối của Lite đạt 500 phần tử sau khoảng 395 giây. Lượt gốc dừng ở 248 phần tử sau khoảng 400 giây khi không có thêm mục để đếm. Bộ đếm phân biệt phần tử DOM, không xác định bài viết duy nhất. Lượt Lite ghi nhận 2.138 tác vụ dài và 3.998 khoảng giữa các khung vượt 33,4 ms. Đây là số liệu của toàn trang, chưa tách được chi phí riêng của Lite. Các lượt cuộn có thời gian chạy chồng nhau, nội dung, quảng cáo và cache khác nhau. Không dùng các lượt này để so sánh tốc độ.

Chỉ đọc cấu trúc và các bộ đếm tổng hợp. Không công bố ảnh chụp, dữ liệu định danh, HTML, trace hay nội dung của phiên đăng nhập. Biểu tượng Messenger và thông báo hiện diện chưa chứng minh việc nhận tin nhắn theo thời gian thực. Chỉ thử các thao tác thay đổi dữ liệu trên mẫu giả lập.
