# Cove

**Your day, in one calm place.**

Ứng dụng cá nhân bằng tiếng Việt cho công việc, hạn chót, lời nhắc và ghi chú. Phiên bản này có giao diện kem ấm – xanh rêu – nâu đất, chuyển động nhẹ và mặc định tôn trọng thiết lập giảm chuyển động của hệ điều hành/trình duyệt; có thể chọn riêng cho Cove nếu muốn.

**Không cần tài khoản, không có máy chủ và không gửi dữ liệu cá nhân đi đâu.**

## Chạy bản web

Yêu cầu Node.js 22.12+ hoặc 24+.

```powershell
npm install
npm run dev
```

Mở [http://localhost:5173](http://localhost:5173).

## Ứng dụng có gì

- Tổng quan việc hôm nay, tiến độ và số việc hoàn thành trong 7 ngày gần nhất.
- Thêm, sửa, xóa, hoàn thành/mở lại công việc; phân loại, mức ưu tiên, giờ đến hạn và lời nhắc.
- Tìm kiếm tiếng Việt không dấu, lọc theo trạng thái/danh mục và sắp xếp danh sách.
- Lịch tháng tương tác và danh sách việc theo ngày được chọn.
- Sổ ghi chú có màu, ghim, tìm kiếm và chỉnh sửa.
- Hoàn tác sau khi xóa hoặc đánh dấu hoàn thành.
- Phím tắt `Ctrl + K` / `⌘ K` để thêm việc nhanh.
- Giao diện thích ứng với máy tính, máy tính bảng và điện thoại.
- Tự lưu dữ liệu vào `localStorage` của trình duyệt.

Dữ liệu mẫu giúp lần mở đầu tiên dễ khám phá. Bạn có thể chỉnh sửa hoặc xóa từng mục. Dữ liệu gắn với trình duyệt và thiết bị hiện tại; chưa có đồng bộ đám mây.

### Nhắc việc

Trong lúc **Cove** đang mở, lời nhắc sẽ xuất hiện trong ứng dụng. Nhấn biểu tượng chuông và cho phép thông báo nếu muốn nhận thông báo hệ điều hành. Phiên bản hiện tại không chạy nền hoặc gửi nhắc việc khi đã đóng ứng dụng.

Cove Desktop dùng **Rust + WebView2**, **không dùng Electron**. Ứng dụng chạy bằng runtime WebView2 có sẵn trên Windows thay vì gói thêm Chromium riêng.

Trên Windows, thanh tiêu đề nằm liền trong giao diện Cove thay vì là thanh Windows rời rạc. Kéo vùng tiêu đề để di chuyển, hoặc nhấn đúp để phóng to/khôi phục. Ba nút thu gọn, phóng to/khôi phục và đóng dùng lệnh cửa sổ Tauri thật; không phải hiệu ứng CSS giả lập và không xuất hiện trên bản web. Capability `main` chỉ thêm bốn quyền cho đúng các thao tác này và kéo cửa sổ, không mở quyền focus, filesystem, shell hay remote content. Sidebar dùng scrollbar mảnh với nền trong suốt, không mũi tên Windows; vẫn cuộn được bằng chuột và bàn phím khi cửa sổ thấp.

### Cài đặt

```powershell
.\desktop\Cove-Setup-1.1.0-x64.exe
```

Có thể chạy bình thường hoặc cài im lặng cho người dùng hiện tại:

```powershell
Start-Process .\desktop\Cove-Setup-1.1.0-x64.exe -ArgumentList '/S' -Wait
```

Bộ cài chưa được ký số nên Windows SmartScreen có thể cảnh báo khi cài từ file mới tải.

### Phát triển và đóng gói

Yêu cầu Windows 10/11 64-bit, WebView2 Runtime, Rust stable/Cargo và Node.js.

```powershell
npm run dev:desktop      # Vite + cửa sổ native Rust
npm run build:desktop    # Release optimized, tạo bộ cài Windows x64
npm run test:native      # Test native trên WebView2 thật, dùng profile thử riêng
```

Cấu hình nằm ở `src-tauri/tauri.conf.json`; bắt đầu bằng `npm install` nếu chưa có phụ thuộc frontend. App chạy giao diện local, không cần dev server. WebView không được cấp Node, shell, remote URL hay quyền filesystem.

### Cập nhật từ Nhịp

- App identifier `com.nhip.planner` được giữ để nhận diện nâng cấp. Bản Windows được cài cho người dùng hiện tại tại `%LOCALAPPDATA%\Cove`; khi chuyển từ Nhịp, Nhịp được gỡ bằng uninstaller của nó nhưng thư mục dữ liệu cũ được giữ nguyên.
- Shortcut Desktop/Start Menu mới là **Cove**; shortcut Nhịp được dọn dẹp khi cập nhật.
- Trước lần thay thế đầu tiên, `node scripts/export-existing-windows.cjs` mở bản Nhịp đã cài để xuất đúng storage local của app vào `%APPDATA%\nhip-personal-planner\cove-legacy-export.json`. Script không ghi đè một bản export khác dữ liệu. Không dùng lại bản cũ sau khi Nhịp đã được gỡ.
- Khi Cove mở lần đầu, shell Rust đọc, giới hạn kích thước và kiểm tra schema export trước khi đưa vào localStorage.
- Dữ liệu dùng key `nhip-planner-v1` được giữ nguyên để tương thích. Bản sao cũ không bị xóa.
- **Nếu Cove đã có dữ liệu, không ghi đè bằng dữ liệu cũ.**
- Browser và desktop vẫn lưu độc lập; **chưa có đồng bộ server** hoặc đồng bộ thư mục giữa các máy.

## Kiểm tra chất lượng

```powershell
npm test              # Schema planner và validation dữ liệu
npm run build         # TypeScript + production web
npm run test:e2e     # Luồng dùng, mobile, branding và reduced-motion Chromium
npm run test:native  # Cửa sổ Rust/WebView2, lưu qua hai lần khởi chạy, nhập dữ liệu cũ
```

Lần đầu chạy kiểm thử browser: `npx playwright install chromium`.

### Kiểm tra bản đã cài và kích thước

Trên máy đã export Nhịp, `node scripts/test-installed.cjs` kiểm tra chính `%LOCALAPPDATA%\Cove\cove-app.exe` bằng một bản copy của export trong profile tạm riêng. Nó kiểm tra số việc/ghi chú, file export không đổi và runtime Rust; không thay đổi dữ liệu của cửa sổ Cove thông thường.

- Installer Electron trung gian: `124,243,797` bytes (~`118.5 MiB`).
- Installer native bàn giao: `1,224,045` bytes (~`1.17 MiB`), giảm khoảng `99%` dung lượng file cài.
- Executable native: `3,653,632` bytes (~`3.48 MiB`). WebView2 Runtime dùng chung với hệ thống, không gói vào installer.

- Chuyển trang thấy rõ và modal có nhịp nảy; minh họa sóng/mặt trời/lá chuyển động nhẹ liên tục.
- Vòng tiến độ, thanh tuần, dấu hoàn thành, ghim và nút bấm có phản hồi trực quan.
- Hỗ trợ bàn phím: Escape đóng overlay, Tab giữ trong popup/menu/modal và focus trả về nút đã mở.
- Tôn trọng `prefers-reduced-motion`; không thêm thư viện animation nặng.

### Chọn chuyển động riêng cho Cove

Tùy chọn **Chế độ chuyển động** ở thanh bên có ba lựa chọn, được lưu trên thiết bị:

- **Theo hệ thống** (mặc định): làm theo `prefers-reduced-motion` mà app nhận được từ trình duyệt/WebView.
- **Cho phép**: cho phép chuyển động trong Cove nếu bạn muốn, kể cả khi tín hiệu trên được bật. Chỉ áp dụng cho Cove, **không thay đổi cài đặt Windows**.
- **Giảm tối đa**: luôn dừng chuyển động và chạy lại hiệu ứng đón chào, kể cả khi hệ thống không yêu cầu giảm.

Chế độ này dùng chung cho CSS, replay, chuyển trang, vòng tiến độ và hành vi đóng popup/modal. Preference lưu trong key riêng `cove-motion-preference-v1`, tách khỏi dữ liệu việc và ghi chú. Có thể chọn lại bất kỳ lúc nào.

### Nhịp và giảm chuyển động

Hiệu ứng chuyển trang trượt 24px trong khoảng nửa giây; modal trượt vào có một nhịp nảy nhẹ. Minh họa trên dashboard có sóng, mặt trời và điểm nổi chuyển động chậm vô hạn. Việc vừa hoàn thành và thông báo tương ứng có dấu tick/phản hồi nảy.

Nút **Xem lại chuyển động** dưới lời chào giúp chạy lại hiệu ứng mà không cần đóng/mở app. Nó chạy lại khối lời chào, vòng tiến độ và minh họa, giữ focus trên nút và không thay đổi việc/ghi chú. Khi Cove đang ở chế độ giảm chuyển động (theo máy hoặc bạn chọn trực tiếp), nút được vô hiệu hóa và giải thích lý do qua tooltip.

`tests/motion.spec.ts` kiểm tra replay qua hai lần bấm, giữ một cảnh minh họa và không chấp nhận cảnh báo React key trùng. Test cũng so sánh hai ảnh chụp của cảnh: **pixel phải thực sự thay đổi**, không chỉ có giá trị CSS animation. `tests/motion-preference.spec.ts` kiểm tra tùy chọn riêng: khi `reduce` của hệ thống đang bật, chọn **Cho phép** phải làm pixel thay đổi; **Giảm tối đa** phải dừng scene, giữ preference qua reload và không sửa dữ liệu planner. Kiểm tra này chạy cùng kiểm thử đầy đủ của mobile và reduced-motion. CSS làm toàn bộ chuyển động giao diện, vòng tiến độ dùng `requestAnimationFrame` và dừng sau mỗi lần cập nhật. Cài đặt `prefers-reduced-motion: reduce` tắt chuyển động và ngay khôi phục giá trị tiến độ thực. Menu, popup và modal giữ focus bàn phím đúng phạm vi, tôn trọng Escape và trả focus về nút đã mở. Màu kem, xanh rêu và terracotta được dùng nhất quán trên desktop/mobile.

### Số liệu đo trên máy này

Đây là **snapshot Working Set tổng của shell Rust/Electron và các tiến trình browser con**, không phải benchmark độ trễ:

- Nhịp trước khi gỡ: `320,520,192` bytes (~`305.7 MiB`).
- Phiên kiểm tra cuối trên bản cài, trong profile riêng với dữ liệu 6 việc/3 ghi chú: `439,652,352` bytes (~`419.3 MiB`).
- Cửa sổ Cove đang mở ở thời điểm quan sát sau: `521,277,440` bytes (~`497.1 MiB`).

**Bản cài nhẹ hơn nhiều, nhưng các phép đo này không cho thấy bộ nhớ nhẹ hơn.** Không nên khẳng định Cove nhanh hơn chỉ từ kích thước file.

## Công nghệ

React 19 + TypeScript + Vite + Lucide icons. Shell Windows là Tauri/Rust với WebView2 hệ thống; dữ liệu phiên bản hiện tại lưu trong localStorage của từng môi trường.
