---
name: gpa-ui
description: Thiết kế và sửa giao diện React của dự án GPA Calculator (trang, bảng điểm, số liệu GPA, modal, form) bằng Tailwind v3 và token màu theo DESIGN.md, có theme sáng/tối, framer-motion và nội dung tiếng Việt. Dùng khi tạo mới hoặc chỉnh giao diện trong frontend/src.
---

# Giao diện GPA Calculator

Đọc `DESIGN.md`, `frontend/src/index.css`, `frontend/tailwind.config.js` và trang liên quan trước khi sửa. Phần gọi API và xử lý lỗi theo skill `add-feature`.

Nếu có skill `frontend-design`, dùng cách tư duy của nó. **Khi hai bên mâu thuẫn, ràng buộc trong file này được ưu tiên.**

## 1. Tư duy thiết kế

- **Chủ thể:** sinh viên xem điểm, thường trên điện thoại. Mỗi màn hình trả lời một câu hỏi chính ("GPA của tôi bao nhiêu?", "Học kỳ này môn nào kéo điểm xuống?").
- Trước khi viết code, nêu ngắn: câu hỏi chính, thứ tự thông tin, phác thảo bố cục bằng ASCII. Điểm nhấn duy nhất là dải navy với con số chính; phần còn lại giữ yên tĩnh.
- Tự kiểm tra: bố cục có giống một dashboard bất kỳ không? Nếu có thì sắp lại theo dữ liệu thật (học kỳ, môn, tín chỉ, điểm).
- Khác biệt đến từ **bố cục, cỡ chữ, khoảng trắng**, không từ màu, font hay CSS mới.
- Tránh: bọc mọi thứ trong thẻ giống hệt nhau, nhãn viết hoa toàn bộ, tô riêng một từ trong tiêu đề, thêm gradient trang trí hay chữ gradient mới.
- Sửa trang có sẵn thì giữ ngôn ngữ thị giác hiện tại; không thiết kế lại ngoài phạm vi được yêu cầu.

## 2. Ràng buộc CSS

- Chỉ dùng class **Tailwind v3**, token màu và class chung. Không thêm thư viện UI, `style={{...}}` cho màu, hay mã màu viết tay.
- Không dùng bảng màu mặc định (`slate`, `gray`, `white`, `emerald`...) và không dùng `dark:`. Token tự đổi theo theme.
- Font: Archivo. `num` cho số thẳng cột (kể cả mã học phần), `figure` cho số lớn chữ hẹp. Không dùng chữ đơn cách.
- Góc vuông; chỉ nút, ô nhập và nhãn điểm dùng `rounded` (2px). Không bao khung từng khối: dùng `sheet`.
- Vàng `highlight` chỉ có nghĩa "bạn đang ở đây" (ô đang nhập, mục đang chọn) hoặc cảnh báo vượt tín chỉ trên dải navy.
- Không gradient, kính mờ, chữ gradient, bóng phát sáng.

| Vai trò | Class |
|---|---|
| Nền trang / khối / nền phụ, hover | `bg-canvas` / `bg-surface` / `bg-subtle` |
| Viền chia / viền nổi | `border-line` / `border-line-strong` |
| Chữ chính / phụ | `text-fg` / `text-fg-muted` |
| Dải navy, hành động chính / chữ phụ trên dải | `board` hoặc `bg-board text-board-fg` / `text-board-muted` |
| Vị trí đang đứng | `bg-highlight text-highlight-fg` |
| Chữ liên kết | `text-link` |
| Xóa, lỗi | `text-danger` |
| Thành công / cảnh báo | `text-success` / `text-warning` |
| Điểm chữ | `GradeBadge`, `GRADE_STYLES` trong `utils/grades.js` |

Class chung (`index.css`, nằm trong `@layer components` nên utility ghi đè được): `board`, `sheet`, `sheet-head`, `page-title`, `section-title`, `figure`, `check`, `btn-primary`, `btn-secondary`, `btn-ghost`, `btn-icon`, `btn-icon-board`, `link`, `field-label`, `input-field`, `table-head`, `table-cell`, `num`.

Component dùng lại: `Modal`, `Combobox` (ô chọn có tìm kiếm, chỉ nhận giá trị trong danh sách), thông báo qua `notify` (`utils/notify.jsx`), `AuthShell`, `Board` / `PageBody` / `BoardStat`, `GradeBadge`, `Dropdown` (chỉ chọn, thay cho `<select>`), `GradeInput` (ô chọn điểm), `RollingNumber`, `Spinner`. Không tự dựng hộp thoại mới.

## 3. Bảng điểm và số liệu

- Mỗi màn hình mở đầu bằng `Board`, trang nội dung nằm trong `PageBody`. Một số chính cỡ lớn nhất (`text-8xl` trở lên) kèm `/ 4.00`; số phụ dùng `BoardStat`.
- Ô nhập điểm dùng `GradeInput` trong vùng `data-grade-scope`; không khóa ô khi đang lưu vì mất focus.
- GPA luôn `toFixed(2)`, điểm hệ 4 `toFixed(1)`, dấu chấm thập phân. Chưa có tín chỉ thì hiện "—".
- Cột chữ canh trái; cột số canh phải; điểm chữ canh giữa.
- Dùng `<table>` thật, `<th scope="col">`. Ở 360px ẩn cột phụ (`hidden sm:table-cell`) và đưa thông tin xuống dưới tên.
- Không tự tính lại GPA ở frontend nếu API đã trả. Đổi bảng quy đổi thì sửa đủ 4 file ghi trong `CLAUDE.md`.

## 4. Chuyển động (`framer-motion`)

- 0.15–0.25s; riêng số GPA lăn từng chữ số bằng lò xo (`RollingNumber`), kèm mức chênh hiện vài giây.
- Không animate khi tải trang. Chỉ cho biết điều gì vừa thay đổi: hàng thêm/xóa (`AnimatePresence initial={false}`, `key` là id, `<tr>` chỉ `opacity`), mở/đóng `Modal`.
- Không animate vô hạn, trừ spinner. `MotionConfig reducedMotion="user"` đã đặt ở `main.jsx`.

## 5. Nội dung tiếng Việt

- Mọi chữ hiển thị (kể cả `placeholder`, `aria-label`, `title`, toast) viết tiếng Việt có dấu, tự nhiên.
- Dùng thống nhất: "Học kỳ", "Môn học", "Mã học phần", "Tín chỉ", "Điểm chữ", "GPA tích lũy", "GPA học kỳ".
- Viết hoa đầu câu: "Thêm học kỳ", không "Thêm Học Kỳ".
- Nút nói đúng hành động ("Lưu thay đổi", không "Gửi"); toast dùng cùng động từ.
- Màn hình trống nói việc cần làm: "Chưa có môn học nào. Thêm môn đầu tiên để xem GPA."
- Thông báo lỗi nêu điều gì hỏng và cách xử lý.

## 6. Kiểm tra trước khi báo xong

- [ ] `npm run build` trong `frontend/` chạy được.
- [ ] Không có class bảng màu mặc định, `dark:` hay mã màu viết tay trong file đã sửa.
- [ ] Xem cả theme sáng và tối, ở 360px và desktop.
- [ ] Dùng được bằng bàn phím, thấy rõ focus (viền focus mặc định trong `index.css`); nút chỉ có icon có `aria-label`.
- [ ] Số liệu có `tabular-nums`; có trạng thái đang tải, trống, lỗi.

Mục nào chưa kiểm tra được thì nói rõ là chưa kiểm tra.
