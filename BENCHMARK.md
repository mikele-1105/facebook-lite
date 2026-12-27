# Kiểm thử Facebook Lite 0.1.5

## Facebook thật

**Trung vị số yêu cầu video trước khi bấm phát giảm từ 152 xuống 9 so với 0.1.4, khoảng 94%.** Ba lượt 0.1.5 vẫn có 9, 9 và 2 yêu cầu. Trình phát được Lite nhận diện có thể chờ thao tác của người dùng trước khi nhận dữ liệu. Chưa chặn được toàn bộ lưu lượng video trên Home.

[Dữ liệu 9 lượt và phép thử phát riêng](evidence/live-0.1.5.json) dùng bản 0.1.5 có SHA-256 `a604b5c24622367f5dc369cc133cf9826d8be58c9740e08cc9513a5cb680de7f`. Mỗi lượt dùng tiến trình render khác nhau và tiến trình đó đã thoát sau khi đóng tab.

| Trung vị 3 lượt | Gốc | 0.1.4 | 0.1.5 |
| --- | ---: | ---: | ---: |
| CPU trước khi cuộn | 3,38 s | 3,37 s | 3,44 s |
| CPU khi cuộn | 8,27 s | 7,60 s | 7,17 s |
| CPU khi nghỉ | 0,59 s | 0,82 s | 0,85 s |
| RSS trước khi cuộn | 551 MiB | 544 MiB | 538 MiB |
| RSS sau khi cuộn | 1075 MiB | 989 MiB | 891 MiB |
| RSS sau khi nghỉ | 1129 MiB | 925 MiB | 751 MiB |
| Heap JS sau khi cuộn | 252 MiB | 196 MiB | 260 MiB |
| Yêu cầu video trong DevTools | 212 | 152 | 9 |
| Sự kiện loadedmetadata | 13 | 9 | 1 |
| Sự kiện playing | 0 | 0 | 0 |
| Mục video trong Resource Timing | 2 | 9 | 9 |
| Mục ảnh JPG, JPEG, WebP và AVIF | 226 | 215 | 228 |
| Dung lượng ảnh ghi nhận được | 12,47 MiB | 13,04 MiB | 13,43 MiB |
| Mục GraphQL | 17 | 16 | 18 |
| Tổng mục Resource Timing | 473 | 450 | 468 |
| Tổng transferSize của trang | 17,12 MiB | 19,94 MiB | 16,12 MiB |
| Quãng đường cuộn | 18713 px | 18557 px | 18020 px |

So với 0.1.4, CPU khi cuộn thấp hơn 5,7% và RSS ngay sau cuộn thấp hơn 9,9%. CPU trước khi cuộn và lúc nghỉ nhích lên. Heap JS sau cuộn tăng 64 MiB. Mẫu nhỏ, độ dài cuộn và nội dung không giống nhau, nên các số này chưa chứng minh hiệu năng sẽ cải thiện ở mọi phiên.

Ảnh chiếm phần lớn dung lượng mà trang ghi nhận được. Trung vị dung lượng ảnh tăng 0,39 MiB so với 0.1.4. Các ảnh lớn đã kiểm tra trên Home thường chỉ có một URL, kể cả khi kích thước gốc lớn hơn nhiều so với khung bài. Chưa đo được mức tiết kiệm byte ảnh trên Facebook thật. Trung vị dung lượng JavaScript giảm từ 4,19 xuống 0,62 MiB, gần bằng chênh lệch tổng `transferSize`. Khác biệt bộ nhớ đệm có thể ảnh hưởng lớn đến kết quả. Không dùng mức giảm tổng này để ước lượng số byte tiết kiệm nhờ trì hoãn video.

### Cách đo

Chạy luân phiên 3 lượt mỗi cấu hình trên News Feed đã đăng nhập trong Chrome macOS. Mỗi lượt mở tab mới, nạp userscript qua Chrome DevTools `initScript` cho hai bản Lite, đợi ít nhất 10,5 giây, cuộn 40 bước 500 px cách nhau 400 ms, nghỉ 5 giây. Không bấm phát trong 9 lượt. Nội dung, bộ nhớ đệm và quãng đường cuộn thực tế có thể khác nhau. Không dùng số tuyệt đối từ đợt đo trước làm đối chứng.

- CPU là số giây CPU tích lũy từng giai đoạn từ `ps` của tiến trình render. RSS là bộ nhớ thường trú ở từng mốc. Không tính riêng GPU, tiến trình mạng hoặc toàn bộ Chrome. Heap JavaScript là giá trị trình duyệt báo cáo.
- `devtoolsVideo` đếm yêu cầu có đuôi MP4, M4S hoặc WebM trong danh sách mạng của tab, gồm nhóm Media, Fetch, XHR và Other. Có cả các yêu cầu từng đoạn, có thể có âm thanh, thông tin khởi tạo hoặc yêu cầu không hoàn tất. Không suy ra số video hay dung lượng từ con số này.
- Các mục và byte còn lại đến từ Resource Timing của trang. `rtVideo` dùng cùng nhóm đuôi video, `photoBytes` tính JPG, JPEG, WebP và AVIF toàn trang, kể cả ảnh bìa. `transferSize` không đo đủ dữ liệu worker, cache hay tài nguyên khác nguồn và không chứa byte tải lên. Không cộng số yêu cầu DevTools vào số mục Resource Timing vì hai tập có phần trùng.
- `metadata` và `playing` đếm sự kiện của video bên trong `[data-virtualized]` ngoài hộp thoại và nhật ký trò chuyện. `videoButtons` và `deferredPhotos` là số phần tử ở cuối lượt, không phải tổng cả lượt.

### Kiểm tra riêng

Trên một bài Facebook thật, trước khi nhấn phím cách trên nút **Tải và phát video**, DevTools ghi nhận 0 yêu cầu video. Trình phát có `readyState=0` và bộ đệm rỗng. Khoảng 3 giây sau thao tác, có 6 yêu cầu, `readyState=4`, một vùng đã đệm và thời gian phát đạt 2,67 giây. Đây là phép thử riêng với một trình phát được nhận diện.

Trong một lượt kiểm tra bổ sung ngoài 9 lượt, một bài nhiều ảnh có thẻ video 0×0, nguồn blob, không có mã trình phát mà Lite nhận diện. Chrome ghi nhận 2.218 byte âm thanh đã giải mã, 0 byte video đã giải mã và 0 khung hình. Không thể quy mọi yêu cầu MP4 còn lại cho riêng thẻ này.

`npm test` qua 13 kiểm thử. `npm run smoke` qua Chromium và Firefox. Trên trang giả lập, ảnh cách vùng xem 290 px vẫn chờ trong khi ảnh đối chứng đã tải. Khi cuộn lại gần, trình duyệt chọn ảnh 240w và không tải bản 1440w. Kiểm thử worker giả lập bao gồm nút Phát, bàn phím, thao tác giả, khung tái sử dụng, video trong cụm ảnh, thay đổi cài đặt, chat, hộp thoại, livestream và chuyển trang. Chưa kiểm thử qua trình quản lý userscript hoặc gửi tin nhắn thật.

# Kiểm thử Facebook Lite 0.1.4

## Facebook thật

Bản so sánh là 0.1.3. Bản 0.1.4 có SHA-256 `760a2fb2f6d425f55d22e27733d8e562f4e24a0cd7dd6c7efda5669007a152d9`. [Chín lượt đo](evidence/live-0.1.4.json) dùng cùng phiên Facebook đã đăng nhập trên Chrome macOS. Chrome DevTools nạp mã bằng `initScript`. Chạy từng tab riêng theo thứ tự luân phiên. Mỗi lượt đợi ít nhất 10,5 giây, cuộn 40 bước 500 px cách nhau 400 ms rồi nghỉ 5 giây. Quãng đường thực tế có thể ngắn hơn do Facebook tự điều chỉnh vị trí cuộn.

### Kết quả

**Giảm tải trước JavaScript, chưa thấy giảm tổng CPU, RAM hoặc lưu lượng.** Trên cả ba lượt 0.1.4, 5 thẻ gợi ý tải trước script tĩnh được vô hiệu hóa. Chrome vẫn ghi nhận một mục tải trùng nhóm URL đó. Mỗi lượt của hai cấu hình đối chứng có 5 thẻ và 6 mục tải trùng nhóm URL. Số gợi ý đã bỏ qua không tương đương số file tải từ mạng.

| Trung vị của 3 lượt mỗi cấu hình | Gốc | 0.1.3 | 0.1.4 |
| --- | ---: | ---: | ---: |
| CPU trước khi cuộn | 3,20 s | 2,92 s | 3,25 s |
| CPU khi cuộn khoảng 16 giây | 7,55 s | 7,26 s | 7,90 s |
| CPU nghỉ khoảng 5 giây | 0,91 s | 0,48 s | 0,84 s |
| RSS trước khi cuộn | 841 MiB | 902 MiB | 875 MiB |
| RSS ngay sau khi cuộn | 1.129 MiB | 1.110 MiB | 1.164 MiB |
| RSS sau khi nghỉ | 1.160 MiB | 1.093 MiB | 1.170 MiB |
| Heap JS ngay sau khi cuộn | 262 MiB | 209 MiB | 205 MiB |
| Khoảng giữa hai khung trên 33,4 ms | 8 | 13 | 9 |
| Mục Resource Timing | 459 | 485 | 498 |
| Mục JavaScript | 101 | 102 | 99 |
| Mục media | 254 | 279 | 289 |
| Mục GraphQL | 19 | 18 | 22 |
| Dung lượng media | 12,88 MiB | 12,56 MiB | 14,79 MiB |
| Tổng transferSize | 16,15 MiB | 14,18 MiB | 17,18 MiB |
| Khoảng dao động tổng transferSize | 13,86 đến 18,25 MiB | 12,83 đến 14,48 MiB | 16,44 đến 18,09 MiB |

Ở 0.1.4, sau khi cuộn và nghỉ có 12, 24 và 24 ảnh trong bài mang thuộc tính `decoding="async"`. Không có bằng chứng rằng trình duyệt đã tiết kiệm byte từ tùy chọn giải mã này. Trong quá trình khảo sát ban đầu, các thẻ tải trước ảnh có thể nằm ngay dưới `body`, chưa xác định được bài nào sẽ dùng chúng. Lite không chặn các thẻ này hoặc nguồn video. Chỉ kiểm thử việc bỏ gợi ý tải trước tài liệu bài viết và Reel trên trang giả lập.

Chrome sử dụng lại cùng một tiến trình render trong 9 lượt. RSS đo cả bộ nhớ đã giữ lại, không thể quy cho riêng tab. Số request GraphQL và lượng media của bản mới cao hơn bản cũ trong các mẫu này. Dữ liệu hiện có chưa phân biệt được chi phí của mã với khác biệt nội dung bảng tin. Không so sánh số tuyệt đối với các lần đo trong các phiên trước.

### Cách đọc số liệu

- Đo CPU tích lũy và RSS bằng `ps` trên tiến trình render được xác định qua thay đổi CPU và RAM khi mở tab. Không tính toàn trình duyệt hoặc GPU. Các mảng trong JSON ghi ba mốc trước khi cuộn, sau khi cuộn và sau khi nghỉ. CPU tính riêng từng giai đoạn. Số mục tài nguyên và dung lượng cộng dồn từ lúc mở trang.
- `transferSize` là ước lượng phản hồi theo Resource Timing của tài liệu chính. Cache và quyền đọc thông tin khác nguồn có thể làm một số mục trả về 0. Không tính byte tải lên hoặc lưu lượng WebSocket. Phân nhóm theo đuôi đường dẫn trước phần truy vấn. Nhóm JavaScript dùng `.js`, nhóm media dùng `.jpg`, `.jpeg`, `.webp`, `.png`, `.avif`, `.mp4`, `.m4s` và `.gif`. Các tài nguyên thiếu đuôi tương ứng chỉ được tính vào tổng.
- Trong `resources`, `linked` đếm gợi ý tải trước script tĩnh còn `rel=prefetch`. `inert` đếm thẻ tương ứng có `crossorigin` và không có `rel`. `requested` đếm mục Resource Timing trùng URL với một trong các thẻ này, kể cả tải thực thi. Số này có thể lớn hơn số URL. Không ghi lại URL hoặc nội dung tài khoản.
- Các lượt có bài viết, quảng cáo, video và trạng thái cache khác nhau. Chỉ đo các thao tác đọc và cuộn. Việc thấy nút Messenger, nút thông báo và các request GraphQL không xác minh được việc gửi nhận theo thời gian thực.

## So sánh trên cùng dữ liệu giả lập

Chạy sau khi cài môi trường theo [README](README.md#phát-triển).

```sh
npm run build
mkdir -p test-results
git show 4a7af75:facebook-lite.user.js > test-results/baseline-013.user.js
node test/mutations.cjs test-results/baseline-013.user.js
```

[Thử nghiệm trên Chromium](test/mutations.cjs) thay bộ đếm có thẻ trang trí 24 lần cho 40 bài, thêm và gỡ 6 ảnh. Đếm số truy vấn media trên toàn bộ từng bài sau lần quét đầu, bao gồm lúc cập nhật ảnh. [Số liệu chi tiết](evidence/mutations-0.1.4.json) gồm 3 lượt mỗi bản.

| Trung vị | 0.1.3 | 0.1.4 |
| --- | ---: | ---: |
| Quét lại media của toàn bài | 960 | 12 |
| Thời gian JavaScript | 51 ms | 9 ms |
| Thời gian luồng chính bận | 68 ms | 30 ms |
| Ảnh mới được quản lý và khôi phục | 6/6 | 6/6 |

Kết quả trên chỉ áp dụng cho kịch bản cập nhật bộ đếm. Trong `npm run smoke`, [bài thử tải trước](test/prefetch.cjs) dùng dữ liệu giả, xác minh nhóm thẻ hỗn hợp được giữ nguyên, script đã bỏ qua vẫn tải và chạy khi cần, còn phương thức chèn thẻ được khôi phục khi tải trang xong. Các bài thử trên Chromium và Firefox cũng kiểm tra iframe, hộp thoại, vị trí cuộn, bản nháp và thao tác chuyển trang.

---

# Kiểm thử Facebook Lite 0.1.3

## Bộ lọc beacon

Bản thử có SHA-256 `9d5cc69c93349dda74606dbd60b1a3a3a22c6562f99522a811997ea8d2356254`. Kiểm tra lệnh gọi trên Home cho thấy trình gửi gắn với dấu hiệu `__eqmc` sử dụng `navigator.sendBeacon` đến `/ajax/qm/` cùng nguồn, với Blob dạng biểu mẫu. Mã gửi có mốc bắt đầu chạy và rời trang. Lite chỉ kiểm tra dạng request và dấu hiệu của bộ đo. Lite không kiểm tra nội dung sự kiện nên không thể phân biệt hai loại sự kiện dùng cùng dạng request đó.

**Cả 3 lượt 0.1.3 đều chặn được beacon khởi động đã nhận diện.** Mỗi lượt Facebook gốc và 0.1.2 có một lệnh gọi phù hợp và một mục mạng tương ứng. Với 0.1.3, mỗi lượt có một lệnh gọi nhưng không có mục mạng tương ứng. Không có bằng chứng rằng bộ lọc làm giảm CPU hay RAM khi cuộn.

### Kết quả trên Facebook thật

Trung vị của 3 lượt mỗi cấu hình, 9 lượt hợp lệ, xen kẽ thứ tự. Loại một lượt có thao tác người dùng khi đang cuộn. Tổng quãng đường thực đo từ 17.007 đến 20.000 px trong cùng 40 bước. Mọi lượt đều nhận diện được biểu tượng Messenger và thông báo, đồng thời vẫn ghi nhận GraphQL. Chưa xác minh việc nhận tin nhắn hoặc thông báo thời gian thực.

| Chỉ số | Facebook gốc | Lite 0.1.2 | Lite 0.1.3 |
| --- | ---: | ---: | ---: |
| CPU trước khi cuộn | 3,61 s | 3,35 s | 3,49 s |
| CPU khi cuộn khoảng 16 giây | 6,47 s | 6,74 s | 6,74 s |
| CPU khi nghỉ khoảng 5 giây | 0,77 s | 0,79 s | 0,96 s |
| RSS trước khi cuộn | 575 MiB | 548 MiB | 556 MiB |
| RSS ngay sau khi cuộn | 837 MiB | 811 MiB | 890 MiB |
| RSS sau khi nghỉ | 820 MiB | 660 MiB | 714 MiB |
| Heap JS ngay sau khi cuộn | 168 MiB | 169 MiB | 165 MiB |
| Số mục Resource Timing | 436 | 462 | 442 |
| Tổng transferSize | 12,31 MiB | 18,57 MiB | 12,31 MiB |
| Khoảng dao động của tổng transferSize | 11,47 đến 16,32 MiB | 10,82 đến 22,78 MiB | 11,72 đến 13,29 MiB |
| Beacon mục tiêu ghi nhận trên mạng mỗi lượt | 1 | 1 | 0 |
| transferSize của beacon mục tiêu | 406 byte | 406 byte | 0 byte |

Tổng lưu lượng thay đổi theo nội dung, video và cache. Chênh lệch 6,26 MiB giữa trung vị của hai bản Lite lớn hơn rất nhiều so với 406 byte phản hồi của beacon. Không thể quy chênh lệch đó cho bộ lọc. Ba lượt mỗi cấu hình cũng chưa đủ để kết luận bản mới gây tăng RSS hoặc CPU khi nghỉ.

## Cách đo trên Facebook thật

Chạy lần lượt từng tab trong cùng phiên Chrome đã đăng nhập trên macOS. Chrome DevTools nạp userscript bằng `initScript` khi tạo tài liệu. Mỗi lượt kiểm tra bảng tin, biểu tượng Messenger và thông báo, chờ tối thiểu 10,5 giây từ đầu điều hướng rồi cuộn 40 bước 500 px cách nhau 400 ms. Sau khi cuộn, chờ thêm khoảng 5 giây. Không gửi tin nhắn, thích, chia sẻ hoặc bình luận.

- Đo thời gian CPU tích lũy và bộ nhớ thường trú (RSS) bằng `ps` của macOS. Chọn tiến trình render qua mức tăng CPU và RSS sau khi mở tab, ưu tiên tiến trình mới. Dữ liệu không bao gồm toàn trình duyệt hoặc GPU. Đo heap JS bằng `performance.memory`, không ép thu gom rác.
- Mỗi cấu hình có cùng bộ đếm tạm để quan sát số lần trang gọi beacon phù hợp, kể cả khi Lite chặn. So sánh với các mục có loại `beacon` và đường dẫn tương ứng trong Resource Timing. Số liệu kết thúc trước khi đóng tab nên không bao gồm mốc rời trang lúc đóng.
- Đếm mục tài nguyên hoàn tất của tài liệu chính và cộng `transferSize`. Theo [MDN](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming/transferSize), chỉ số này ước tính dung lượng phản hồi và có thể bằng 0 do cache hoặc giới hạn khác nguồn. Không tính dữ liệu tải lên, nội dung WebSocket hay toàn bộ byte trên đường truyền.
- Các mảng số trong [dữ liệu tổng hợp](evidence/live-0.1.3.json) theo thứ tự trước khi cuộn, ngay sau khi cuộn và sau khi nghỉ. Số mục tài nguyên và dung lượng được cộng dồn. CPU tính riêng cho từng giai đoạn. Không lưu URL của phiên, chi tiết request, dữ liệu nhận dạng hay nội dung của bảng tin.
- Chạy `npm test` và `npm run smoke` với dữ liệu giả. [Kiểm thử bộ lọc](test/telemetry.cjs) kiểm tra beacon trước khi bảng tin xuất hiện, các lệnh không khớp, bật tắt và điều hướng trên Chromium và Firefox. [Kiểm thử đơn vị](test/telemetry.test.cjs) kiểm tra khôi phục hàm gốc và khả năng tương thích khi mã khác thay hàm.

---

# Kiểm thử Facebook Lite 0.1.2

Bản đã kiểm tra có SHA-256 `48797c6df1e679786b31fe74e5649cbac1ceb24e15355f7eaf59cd6c188c2d11`. Kiểm tra phiên bản này tập trung vào bảng tin phía sau hộp thoại và việc tải ảnh ở phần bị ẩn. Bảng số liệu CPU và RAM bên dưới thuộc các phiên bản trước.

## Mở trực tiếp trên Chrome đã đăng nhập

Dùng Chrome DevTools nạp userscript vào tài liệu mới. Kiểm tra cấu trúc và kích thước trên cùng ba dạng URL với 0.1.1 và 0.1.2. Không lưu liên kết cá nhân, dữ liệu tài khoản hoặc nội dung hộp thoại.

| Trang | 0.1.1 | 0.1.2 |
| --- | --- | --- |
| Bài cá nhân | Bảng tin 744 px, hiện hai thanh bên | Bảng tin 680 px, ẩn hai thanh bên |
| Bài nhóm qua permalink | Bảng tin 744 px, hiện hai thanh bên | Bảng tin 680 px, ẩn hai thanh bên |
| Reel mở thẳng | Trình phát riêng | Trình phát riêng, không có bảng tin phía sau |

Ở cả hai link bài viết, hộp thoại vẫn rộng 700 px. Khi đóng bài cá nhân, trang trở về Home, giữ cùng phần tử bảng tin và thanh công cụ Lite. Lượt thử Reel thật chỉ có trình phát riêng. Trường hợp Reel mở trên bảng tin được kiểm tra bằng dữ liệu giả lập.

Trên Home, bài cá nhân và bài nhóm, 5 ảnh trong vùng ẩn đều có `loading="lazy"` nhưng cả 5 đã có dữ liệu ở thời điểm đo. Mỗi lượt đều ghi nhận beacon và request GraphQL. Chưa chứng minh giảm lưu lượng trên Facebook thật.

## Kiểm thử tự động

Chạy `npm test` và `npm run smoke` theo [hướng dẫn](README.md#phát-triển). Ngoài các kiểm thử trước đây, cả Chromium và Firefox đều vượt qua hai bài mới.

- [Hộp thoại](test/overlays.cjs) kiểm tra cả ba dạng URL, chuyển URL trước khi hộp thoại xuất hiện, quay lại, bản nháp, vị trí cuộn, trình phát, loại trừ trang riêng và gỡ Lite khi mất bảng tin.
- [Tải media](test/network.cjs) dùng năm URL ảnh riêng biệt trong trang giả lập, gán nguồn sau khi các vùng được gắn vào DOM. Trước khi bật Lite có 5 URL được yêu cầu. Khi bật Lite, trong cửa sổ đo ban đầu chỉ có 2 URL của phần đầu trang và chat. Khi hiện lại các vùng, trình duyệt tải đủ 5 ảnh. Kiểm thử cũng xác nhận các hàm mạng gốc vẫn giữ nguyên. Thử nghiệm này không đo số byte tiết kiệm được.

---

# Kiểm thử Facebook Lite 0.1.1

## Facebook thật trên Chrome

**Bản 0.1.1 áp dụng bố cục sớm hơn. Kết quả khi cuộn chưa cho thấy giảm CPU hay RAM.** Cả ba lượt của 0.1.1 đều không ghi nhận khung hình nào hiện hai thanh bên trước khi bật Lite. Khoảng thời gian từ khi phát hiện dấu hiệu bảng tin đến khi đánh dấu bố cục Lite lần lượt là 7, 2 và 2 ms. Đây là thời gian sau khi phát hiện bảng tin, không phải tổng thời gian tải trang.

Trung vị của [9 lượt đo](evidence/live-0.1.1.json), mỗi cấu hình 3 lượt.

| Chỉ số | Facebook gốc | 0.1.0 | 0.1.1 |
| --- | ---: | ---: | ---: |
| Từ khi phát hiện bảng tin đến bố cục Lite | N/A | 1.838 ms | 2 ms |
| Khung có thanh bên trước khi bật Lite | N/A | 207 | 0 |
| RSS trước khi cuộn | 600 MiB | 655 MiB | 531 MiB |
| CPU trong khoảng 16 giây cuộn | 6,93 s | 7,12 s | 7,75 s |
| RSS ngay sau khi cuộn | 807 MiB | 871 MiB | 945 MiB |
| Heap JS ngay sau khi cuộn | 150 MiB | 181 MiB | 165 MiB |
| CPU trong 5 giây nghỉ sau khi cuộn | 0,63 s | 0,78 s | 0,53 s |
| RSS sau 5 giây nghỉ | 761 MiB | 780 MiB | 818 MiB |
| Khoảng giữa các khung trên 33,4 ms khi cuộn | 4 | 5 | 8 |

So với 0.1.0, trung vị RSS trước khi cuộn và CPU lúc nghỉ thấp hơn. CPU khi cuộn và RSS cuối lượt lại cao hơn khoảng 9% mỗi chỉ số. Nội dung, video, cache và thời điểm thu gom rác thay đổi theo lượt. Chrome có thể tái sử dụng tiến trình. RSS cuối lượt của riêng bản 0.1.0 dao động từ 697 đến 1.097 MiB. Với ba lượt mỗi cấu hình, chưa đủ dữ liệu để quy các chênh lệch tài nguyên cho riêng script.

### Cách đo

Đo trong Chrome 159 trên macOS, cùng phiên đã đăng nhập. Chrome DevTools nạp mã vào tài liệu mới qua `initScript`. Thử ba cấu hình theo thứ tự luân phiên, mỗi lần chỉ cuộn một tab. Không gửi tin nhắn, thích, bình luận hoặc chia sẻ. Chỉ lưu số liệu tổng hợp.

Mỗi lượt chờ ít nhất 10,5 giây tính từ lúc điều hướng, cuộn 40 lần, mỗi lần 500 px cách nhau 400 ms, rồi nghỉ 5 giây. Facebook tự điều chỉnh vị trí khi tái sử dụng vùng chứa nên quãng đường thực tế có thể chênh lệch. Loại lượt có thao tác của người dùng. Số khung hình trước khi Lite bật được lấy từ các lần gọi `requestAnimationFrame` trong 8,5 giây đầu, kiểm tra chiều rộng bảng tin và hai thanh bên. Phiên thử này không đo độ trễ do Tampermonkey hoặc Violentmonkey chèn mã.

Đo thời gian CPU tích lũy và bộ nhớ thường trú (RSS) bằng `ps` trên máy, chọn tiến trình render có mức tăng CPU rõ rệt khi mở tab. CPU khi cuộn là hiệu giữa hai lần lấy mẫu, tính bằng giây CPU. RSS là ảnh chụp tại từng thời điểm, có thể bao gồm bộ nhớ dùng chung. Chưa tính toàn bộ RAM hay CPU của Chrome, GPU và các tiến trình khác. Bộ nhớ JavaScript trên trang thật lấy từ `performance.memory` mà không ép thu gom rác.

## Đối chứng trên trang giả lập

Bài `test/startup.cjs` giữ trình phân tích HTML ở trạng thái đang tải và kiểm tra trực tiếp bố cục trong khung hình đầu có bảng tin. `npm run smoke` chạy bài này cùng các kiểm thử tương tác, chuyển trang và khôi phục trạng thái trên Chromium và Firefox.

Bài `test/churn.cjs` thêm 1.000 thẻ ảnh không có nguồn tải vào 100 mục, đo heap sau thu gom rác, rồi thay đổi bộ đếm văn bản trong 60 khung hình. Kịch bản này tập trung vào việc lưu trạng thái ảnh và xử lý thay đổi DOM. Để so sánh cùng dữ liệu, chạy sau khi cài môi trường theo [README](README.md#phát-triển).

```sh
npm run build
mkdir -p test-results
git show 5e394b5:facebook-lite.user.js > test-results/baseline.user.js
node test/churn.cjs test-results/baseline.user.js
```

[Sáu lượt đo trên cùng dữ liệu](evidence/churn-0.1.1.json) cho các trung vị sau, với ba lượt mỗi bản.

| Chỉ số | 0.1.0 | 0.1.1 |
| --- | ---: | ---: |
| Thời gian luồng chính bận | 168 ms | 94 ms |
| Thời gian chạy JavaScript | 119 ms | 5 ms |
| Heap JS sau thu gom rác | 1.988.724 byte | 1.731.140 byte |
| Node | 9.063 | 8.916 |
| Listener | 33 | 27 |

Trong kịch bản này, thời gian luồng chính bận giảm 44% và heap JS giảm 13%. Bản mới bỏ qua các thay đổi văn bản thông thường, không tạo hàm khôi phục riêng cho từng ảnh và hoãn tạo hộp cài đặt đến khi mở lần đầu. Các số này chỉ phản ánh trang giả lập có nhiều cập nhật văn bản và ảnh, không đại diện cho toàn bộ Facebook.

[Bài cuộn 500 mục](evidence/benchmark-0.1.1.json) ghi nhận 324 ms luồng chính bận ở chặng cuối với 0.1.1 và 256 ms ở bản gốc. Bố cục Lite cần 128 khoảng giữa các khung, bản gốc cần 116. [Bài thay 100 mục sáu lần](evidence/recycle-0.1.1.json) ghi nhận 7.816 node và 27 listener từ vòng hai đến vòng sáu. [Bài chạy nền 30 giây](evidence/idle-0.1.1.json) giữ vị trí cuộn và bản nháp trên cả hai tab giả lập. Lượt 30 phút ở phần dưới thuộc phiên bản trước.

---

# Kết quả cũ của Facebook Lite 0.1.0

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

Lượt 30 phút dưới đây dùng bản 0.1.0. Chạy `npm run background` để đo lại. Hai tab Chromium dùng cùng nội dung 100 bài, giữ bản nháp chat giả và vị trí cuộn, sau đó đưa tab trống lên trước. Mỗi phút kiểm tra `document.hidden`, trạng thái module nền, sự tồn tại của cửa sổ chat và các bộ đếm DevTools. Theo dõi sự kiện thay đổi trạng thái hiển thị trong suốt lượt chạy. Khi quay lại kiểm tra vị trí cuộn và bản nháp. Thử nhanh bằng `SECONDS_IDLE=5 npm run background`.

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
