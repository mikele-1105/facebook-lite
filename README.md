# Facebook Lite

Userscript thử nghiệm cho **News Feed trên máy tính**. Lite thu gọn Facebook thành một cột và giữ nút tương tác, Stories, Messenger cùng thông báo của trang gốc. Không cần máy chủ riêng hoặc thư viện lúc chạy. Dự án độc lập, không phải ứng dụng Facebook Lite của Meta.

**[Cài Facebook Lite](https://raw.githubusercontent.com/mikele-1105/facebook-lite/main/facebook-lite.user.js)** · [Kết quả kiểm thử](BENCHMARK.md) · [Mã nguồn](src/)

![Bảng tin một cột với Stories, bài viết và cửa sổ trò chuyện giả lập](evidence/chromium-feed.png)

*Ảnh minh họa dùng toàn bộ dữ liệu giả lập. Giao diện thật phụ thuộc phiên bản Facebook và tài khoản.*

## Cài và sử dụng

1. Cài Tampermonkey hoặc Violentmonkey trên trình duyệt hỗ trợ. Mở [file cài đặt](https://raw.githubusercontent.com/mikele-1105/facebook-lite/main/facebook-lite.user.js) và xác nhận. Nếu trình duyệt hiện mã nguồn, tạo userscript mới, thay toàn bộ nội dung mẫu bằng mã đó rồi lưu. Chỉ bật một bản.
2. Mở [trang chủ Facebook](https://www.facebook.com/) hoặc tải lại tab cũ. Nút **Lite** xuất hiện khi nhận diện được bảng tin. Chọn giao diện, độ rộng 500 đến 900 px, mật độ và các tính năng muốn dùng. Thay đổi có hiệu lực ngay.
3. Nút **Làm mới bảng tin** hiện các bài Lite đang giữ ở đầu danh sách. Khi không có bài chờ, thao tác này có thể tải lại trang. Đóng trình soạn thảo sau khi lưu nháp nếu Lite cảnh báo.
4. Chọn **Dùng Facebook gốc** để gỡ các thay đổi ngay tại chỗ. Nút **Bật Lite** cho phép bật lại. Muốn gỡ hẳn, tắt script trong trình quản lý rồi tải lại.
5. Bật kiểm tra cập nhật trong trình quản lý. `@updateURL` và `@downloadURL` trỏ tới file trên nhánh `main`. Trình quản lý kiểm tra phiên bản theo lịch riêng.

## Phát video theo yêu cầu và ảnh lớn từ phiên bản 0.1.5

**Tối ưu ảnh và video** bật mặc định. Trong bài viết có video được hỗ trợ, bấm nút **▶ Tải và phát video** ở giữa ảnh bìa hoặc chọn nút bằng Tab rồi nhấn Enter hay phím cách. Lite chỉ mở khóa trình phát đó. Việc cuộn qua video, bấm Thích hoặc đổi chất lượng trong cài đặt không mở khóa video. Khi tắt tối ưu media, Lite trả các trình phát còn gắn đúng bài cho Facebook quản lý.

- **Video** có thể được Facebook tải trước bằng worker riêng dù thẻ video đã có `preload="none"`. Lite tạm bọc `Worker.prototype.postMessage` và lọc đúng kênh DASH của Facebook trên Home khi không có hộp thoại. Lite bỏ qua các gói chỉ gồm gợi ý tải trước MP4 không có nhóm. Các gói này có thể đến trước khi có bài trong DOM nên không xác định được từng bài. Lite giữ trong RAM lệnh kết nối trình phát khi khớp mã video với bài trong bảng tin. Lite kiểm tra lại khung và mã video trước khi chuyển lệnh. Lệnh phát trực tiếp, yêu cầu không nhận diện được và các kênh khác đi qua như cũ.
- **Ảnh bài viết** có thể tải trễ. Với ảnh có khung riêng và liên kết xem ảnh, Lite trì hoãn hiển thị ảnh ở xa cho tới khi còn cách vùng xem khoảng 240 px. Trình duyệt có thể hoãn tải những ảnh chưa bắt đầu. Nếu ảnh có `srcset` theo chiều rộng và chưa có `sizes`, Lite gợi ý `sizes="auto"` để chọn theo kích thước hiển thị. Facebook thường chỉ cung cấp một URL. Lite không sửa URL ảnh hoặc tự nén ảnh.

Ảnh bìa, dữ liệu đã tải trước, các trình phát khác, Stories và nội dung ngoài bảng tin vẫn có thể tạo lưu lượng trước khi bấm Phát. Bộ lọc cần chạy trong cùng ngữ cảnh JavaScript với Facebook. Nếu không thấy nút hoặc không phát được, tắt **Tối ưu ảnh và video** trong **Lite** để dùng trình phát gốc.

## Tải trước và media từ phiên bản 0.1.4

**Hạn chế tải trước khi mở trang** bật mặc định. Khi nhận diện được Home, Lite tạm kiểm tra các nhóm thẻ do Facebook chèn bằng `document.head.appendChild` cho tới khi trang tải xong. Lite bỏ thuộc tính `rel` nếu cả nhóm chỉ gồm các gợi ý `prefetch` phù hợp.

- JavaScript tĩnh từ CDN Facebook có thuộc tính `crossorigin`.
- Tài liệu cùng nguồn cho bài cá nhân, Reel hoặc liên kết cố định của bài nhóm có `as="document"`.

Lite giữ nguyên nhóm có lẫn nội dung khác, thẻ `preload`, mã thực thi và yêu cầu khi người dùng mở tính năng. Chỉ phương thức của phần tử `head` trên trang hiện tại được thay tạm thời. Lite không sửa `Node.prototype`. Mở **Chẩn đoán hiệu năng** để xem số gợi ý đã bỏ qua. Bỏ qua một gợi ý không có nghĩa là tiết kiệm được một request. Trình duyệt có thể đã tải file hoặc cần dùng sau đó. Tắt tùy chọn này rồi tải lại để so sánh.

Lite yêu cầu giải mã ảnh bất đồng bộ khi trang chưa chọn chế độ, gợi ý tải trễ iframe trong bài và tạm dừng xử lý bảng tin phía sau khi mở bài hoặc Reel dạng hộp thoại. Các thay đổi trang trí như thay biểu tượng bên cạnh một bộ đếm không còn buộc Lite quét lại toàn bộ bài. Facebook vẫn tự quản lý việc tải trang tiếp theo, GraphQL, nguồn video và bộ đệm.

## Bộ lọc đo thời gian từ phiên bản 0.1.3

**Chặn beacon đo thời gian trang** bật mặc định. Mở **Lite** để tắt riêng bộ lọc. Bật **Chẩn đoán hiệu năng** để xem số lần chặn kể từ lúc tải tài liệu. Số này không phải số byte tiết kiệm được.

Trên các URL Home được hỗ trợ, Lite đặt bộ lọc cho `navigator.sendBeacon` từ `document-start`. Bộ lọc chỉ bỏ qua lệnh gửi đến đúng `/ajax/qm/` cùng nguồn khi trang có dấu hiệu `__eqmc` và dữ liệu là Blob loại `application/x-www-form-urlencoded`. Bộ lọc trả về `true` cho lệnh bị chặn, không đọc nội dung gói tin hoặc lưu URL. Khi tắt bộ lọc, tắt Lite hoặc rời URL Home, các lệnh được chuyển cho trình duyệt. Các tham chiếu mà trang đã lưu trước khi Lite chạy có thể bỏ qua bộ lọc.

Facebook có thể gửi mốc bắt đầu trước khi bảng tin xuất hiện. Khi đó chỉ có thể dựa vào URL và các dấu hiệu trên. Nếu trang đăng nhập dùng cùng URL, bộ lọc có thể chặn mốc sớm trước khi ô mật khẩu xuất hiện. Các lệnh khác, bao gồm GraphQL, WebSocket và các loại telemetry khác, vẫn hoạt động theo Facebook. Cơ chế này không ngăn ghi nhận hoạt động phía máy chủ.

## Bài viết, Reel và tài nguyên ẩn từ phiên bản 0.1.2

Khi Facebook mở bài cá nhân, Reel hoặc bài nhóm trong hộp thoại, Lite giữ nguyên bảng tin phía sau. Thanh công cụ Lite tạm ẩn để nhường chỗ cho hộp thoại. Nếu mở liên kết trực tiếp, Lite tìm bảng tin Home bên ngoài hộp thoại. Khi Facebook mở trình phát Reel riêng hoặc trang chi tiết không có bảng tin phía sau, Lite để nguyên giao diện đó.

Khi bật **Bố cục một cột** và **Tối ưu ảnh và video**, Lite yêu cầu trình duyệt trì hoãn ảnh và không tải trước video ở thanh bên và khung tạo bài đã ẩn. Lite vẫn cho phép tải media ở phần đầu trang, Messenger và hộp thoại. Phần tối ưu media không hủy request đã gửi và không can thiệp GraphQL hay WebSocket. Facebook có thể tải trước tài nguyên, vì vậy ẩn một tính năng không bảo đảm tiết kiệm lưu lượng.

## Khởi động từ phiên bản 0.1.1

Lite bắt đầu theo dõi cấu trúc trang ở `document-start` và áp dụng bố cục khi nhận diện được bảng tin, kể cả lúc HTML còn đang tải. Trang đăng nhập và phần đầu trang vẫn hiển thị. Nếu trình quản lý userscript chèn mã sau khi trình duyệt đã vẽ giao diện gốc, bạn vẫn có thể thấy giao diện đó trong chốc lát.

Lite chỉ tạo hộp cài đặt khi mở lần đầu. Khi bảng tin đã xuất hiện, Lite theo dõi các phần tử cha để phát hiện chuyển trang và xử lý thay đổi bên trong bảng tin riêng. Thay đổi văn bản thông thường như bộ đếm lượt thích không còn khiến Lite quét lại cả bài.

## Phạm vi

- Hoạt động ở đường dẫn `/`, `/?sk=h_nor` và `/?sk=h_chr` trên `https://www.facebook.com` hoặc `https://facebook.com`. Hỗ trợ một số tham số điều hướng phổ biến. Tự gỡ giao diện khi rời bảng tin để đến hồ sơ, Group, Page, trang bài viết riêng, Search, Marketplace, Watch, Reels hoặc Messenger. Không chạy trên trang di động hay trong iframe.
- Mặc định hiển thị một cột 680 px, giữ Stories, bài đề xuất, nhóm và trang được gợi ý. Thu gọn hai thanh bên, lối tắt và khung tạo bài. Lọc quảng cáo, Reels, Marketplace và gợi ý kết bạn khi nhận ra nhãn tiếng Việt hoặc tiếng Anh. Các biến thể nhãn hoặc bố cục khác có thể lọt qua.
- Giữ nút thích, cảm xúc, bình luận, trả lời, chia sẻ qua Messenger, lưu bài và menu gốc. Thu gọn vùng bình luận nhận diện được và ẩn nút GIF, nhãn dán trong bài. Không viết hay gửi nội dung thay người dùng.
- Tận dụng cơ chế cuộn của Facebook ở vùng đã có `data-virtualized`. Ở vùng khác, `content-visibility: auto` cho trình duyệt bỏ qua phần hiển thị ở xa mà không xóa DOM của React. Số bài được vẽ phụ thuộc kích thước màn hình, nội dung và trình duyệt.
- Đặt ảnh ở chế độ tải trễ. Yêu cầu video không tải trước, chặn tự phát và tạm dừng khi ra khỏi vùng xem hoặc khi tab ẩn. Ưu tiên 720p nếu trình phát cung cấp track tương ứng. Có thể chọn 480p, 1080p hoặc tự động.
- Khi tab ẩn, Lite tạm ngừng quan sát thay đổi bên trong Feed, hủy công việc hiển thị đang chờ và quét lại khi trở về. Không tự tải lại trang. Không thay thế `fetch`, `XMLHttpRequest`, timer, WebSocket hay cơ chế cập nhật của Facebook.

![Cài đặt Facebook Lite bằng tiếng Việt](evidence/chromium-settings.png)

## Giới hạn và quyền riêng tư

- Facebook có thể cập nhật dữ liệu nền, tải trước ảnh, bình luận, Stories hoặc kết nối livestream trước khi Lite nhận diện được thành phần. Làm mới thủ công chỉ giữ được một số bài chèn ở đầu danh sách. Nếu Facebook thay cả danh sách hoặc tự sắp xếp lại, nội dung có thể thay đổi trước khi bấm làm mới.
- Chất lượng video, phát GIF dạng ảnh, độ phân giải ảnh và giải phóng bộ đệm phụ thuộc trình duyệt và trình phát gốc. Lite không thay nguồn media. Tắt tối ưu media nếu trình phát của bạn không nhận thao tác phát.
- Giao diện sáng/tối áp dụng cho bảng tin và cài đặt Lite. Hộp thoại, phần đầu trang và Messenger có thể dùng chủ đề Facebook. Bật **Chẩn đoán hiệu năng** để xem số bài, số mục bị ẩn và module bị tắt do lỗi.
- Script lưu tùy chọn trong `localStorage` của Facebook với khóa `facebook-lite-settings-v1`. Không đọc cookie hay token, không xuất nội dung bài viết hay tin nhắn, không gửi telemetry. Để bảo vệ bản nháp, Lite chỉ theo dõi phần tử soạn thảo đã nhận sự kiện nhập liệu. Facebook và trình quản lý userscript vẫn hoạt động theo thiết lập của bạn.
- Bộ lọc đo thời gian chỉ nhắm đến một loại beacon. Chưa có cơ sở để hứa hẹn giảm đáng kể CPU, RAM hoặc tổng lưu lượng. Xem [phương pháp đo và giới hạn](BENCHMARK.md) trước khi đánh giá hiệu năng.

## Phát triển

Dùng Node.js 22 trở lên. Node và Playwright chỉ cần cho phát triển.

```sh
npm ci
PLAYWRIGHT_SKIP_BROWSER_GC=1 npx playwright install chromium firefox
npm test
npm run smoke
npm run benchmark
npm run recycle
node test/churn.cjs
npm run background
```

Các lệnh kiểm thử dùng dữ liệu giả lập trong `test/`, không cần đăng nhập. Lệnh cuối chạy 30 phút. Kết quả nằm ở `test-results/`, được loại khỏi Git. Chỉ dùng dữ liệu giả cho ảnh minh họa công khai.

Sửa mã trong `src/` và chạy `npm run build` để tạo lại `facebook-lite.user.js`. Khi phát hành bản mới, tăng phiên bản trong package bằng `npm version patch --no-git-tag-version`, build và kiểm thử trước khi đưa cả mã nguồn lẫn file cài đặt lên `main`.
