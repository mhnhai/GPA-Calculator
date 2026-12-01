---
name: GPA Calculator
description: Bảng đen học đường, tương phản cao, nhập điểm bằng bàn phím, sáng và tối.
colors:
  canvas: "#ffffff"
  surface: "#ffffff"
  subtle: "#edf0f6"
  line: "#c6ccda"
  line-strong: "#7c869c"
  control: "#6a748c"
  fg: "#0a0d14"
  fg-muted: "#485064"
  board: "#12264a"
  board-hover: "#0a1934"
  board-fg: "#ffffff"
  board-muted: "#b6c6e4"
  highlight: "#ffe14d"
  highlight-fg: "#0a0d14"
  link: "#183e82"
  selection: "#2563eb"
  danger: "#b91c1c"
  success: "#046c4e"
  warning: "#854d0e"
  grade-a: "#046c4e"
  grade-b-plus: "#157638"
  grade-b: "#46700e"
  grade-c-plus: "#854d0e"
  grade-c: "#a84c08"
  grade-d-plus: "#b43a0c"
  grade-d: "#b91c1c"
  grade-f: "#9f1239"
typography:
  hero-number:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "8rem"
    fontWeight: 800
    fontStretch: "68%"
    lineHeight: 1
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    fontStretch: "75%"
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
rounded:
  none: "0"
  sm: "2px"
spacing:
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.board}"
    textColor: "{colors.board-fg}"
    rounded: "{rounded.sm}"
    height: "36px"
    padding: "0 14px"
  button-primary-hover:
    backgroundColor: "{colors.board-hover}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.fg}"
    rounded: "{rounded.sm}"
    height: "36px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.fg}"
    rounded: "{rounded.sm}"
    height: "36px"
  input-focus:
    backgroundColor: "{colors.highlight}"
    textColor: "{colors.highlight-fg}"
---

# Design System: GPA Calculator

## Overview

**Creative North Star: "Bảng đen học đường"**

Mỗi màn hình mở đầu bằng một dải navy chiếm hết bề ngang, chứa con số cần xem. Bên dưới là bảng điểm nền trắng chữ đen, chia bằng đường kẻ. Vàng dạ quang đánh dấu chỗ người dùng đang đứng.

**Key Characteristics:**
- Một con số GPA rất lớn, chữ hẹp đậm, lăn khi đổi.
- Bảng liền mạch thay cho thẻ bo tròn.
- Chọn điểm và chuyển môn không rời bàn phím.
- Điện thoại là màn hình chính.

## Colors

Giá trị trong phần đầu file là theme sáng. Theme tối đổi cùng tên token trong `frontend/src/index.css`, đây là nguồn chuẩn.

- `board` dải navy, thanh trên, tab đáy, đầu hộp thoại, nút chính; `board-muted` chữ phụ trên dải.
- `highlight` ô đang nhập, mục đang chọn, mục đang trỏ trong danh sách.
- `fg` chữ chính và đường kẻ đậm, `line` chia hàng, `subtle` hover và dòng nhập.
- `link` liên kết và viền focus ngoài dải navy.
- `selection` nền chữ bôi đen (chữ trắng), khác vàng để thấy được trong ô đang nhập.
- Tám màu `grade-*` cho điểm chữ, nền là chính màu đó ở 10%, viền 30%.

### Named Rules
**Quy tắc vàng.** Vàng chỉ có nghĩa "bạn đang ở đây". Ngoại lệ duy nhất: số tín chỉ vượt tối đa trên dải navy. Không dùng để trang trí.

**Quy tắc màu có nghĩa.** Ngoài navy và vàng, màu chỉ nói về điểm hoặc trạng thái, và luôn đi kèm chữ.

## Typography

Một họ **Archivo**, dùng trục độ rộng.

- **Số chính** (`figure`, 800, rộng 68%): GPA tích lũy 6–8rem; GPA học kỳ và dự kiến 6rem; số phụ 1.875–2.25rem.
- **Tiêu đề trang** (`page-title`, 800, rộng 75%).
- **Tiêu đề khối** (700, 1rem).
- **Nội dung** (400, 0.875rem). Ô nhập 1rem trên điện thoại để iOS không phóng to.
- **Đầu cột và ghi chú** (600, 0.75rem).

### Named Rules
**Quy tắc chữ số.** Điểm, GPA, tín chỉ và mã học phần dùng `tabular-nums`, cột số canh phải.

## Layout

Dải navy và nền chạy hết bề ngang, nội dung rộng tối đa 64rem, lề 16px. Thanh trên cao 56px. Dưới 768px, điều hướng chuyển thành 4 tab đáy cao 56px, có chừa safe-area. Dưới 640px, bảng ẩn cột phụ và đưa thông tin xuống dưới tên; nút cao 40px.

- **Bảng điểm:** mọi học kỳ trong một bảng, mỗi kỳ một dòng tiêu đề có GPA, mở ra là các môn. Học kỳ mới nhất mở sẵn.
- **Chi tiết học kỳ:** bảng sửa trực tiếp, dưới cùng là dòng thêm môn.
- **Mục tiêu:** tiêu đề danh sách môn còn lại bám dưới thanh trên, kèm GPA dự kiến.
- **Đăng nhập:** trên desktop, cột navy trái đứng yên, form bên phải.

## Elevation & Depth

Phẳng. Phân lớp bằng đường kẻ và nền. Chỉ hộp thoại và danh sách nổi có bóng.

## Shapes

Góc vuông. Nút, ô nhập và nhãn điểm bo 2px. Không bao khung từng khối: `sheet` chỉ có đường kẻ 2px ở trên.

## Components

- **Nút:** chính (nền navy), phụ (viền đen), mờ (chỉ chữ), nút biểu tượng 32–36px, `btn-icon-board` trên dải navy. Luôn có `aria-label` khi chỉ có biểu tượng.
- **Ô nhập:** đang focus thì nền vàng, viền đen.
- **Ô điểm (`GradeInput`):** `Dropdown` có màu theo điểm. Chọn trong danh sách là lưu ngay (bấm, Space hoặc mũi tên để mở). Khi đóng: gõ chữ (và dấu +) đổi lựa chọn, Enter / Shift+Enter lưu rồi xuống hoặc lên, Tab lưu, Esc trả lại. Không khóa khi đang lưu.
- **Dòng thêm môn:** gõ mã hoặc tên, Enter chọn, chọn điểm, Enter thêm rồi quay lại ô mã. Điểm để trống lúc đầu.
- **Số lăn (`RollingNumber`):** từng chữ số cuộn lên khi tăng, xuống khi giảm; mức chênh hiện 3,5 giây. Máy bật giảm chuyển động thì đổi ngay.
- **Danh sách chọn:** toàn ứng dụng không dùng `<select>` mặc định. `Combobox` (gõ để lọc) và `Dropdown` (chỉ chọn) dùng chung kiểu trong `utils/floatingList.js`: viền đen 2px, mục đang trỏ nền vàng, tên đậm và mô tả nhỏ.
- **Hộp thoại:** viền đen 2px, đầu navy; giữa màn hình trên máy tính, trượt từ đáy trên điện thoại. Đóng bằng Esc, bấm nền hoặc nút đóng.
- **Xác nhận xóa:** hộp thoại dùng chung (`confirmAction`), nút Hủy nhận focus trước, nút xóa nền `danger` ghi đúng hành động.
- **Thông báo:** giữa cạnh trên, nền `surface`, viền 2px theo trạng thái, có nút đóng.

## Do's and Don'ts

### Do:
- **Do** dùng token màu để cả hai theme tự đúng.
- **Do** đặt con số chính trên dải navy.
- **Do** hiện "—" khi chưa có tín chỉ.

### Don't:
- **Don't** dùng gradient, kính mờ, chữ gradient, bóng phát sáng.
- **Don't** bọc nội dung trong thẻ bo tròn giống hệt nhau.
- **Don't** dùng vàng để trang trí.
- **Don't** animate khi tải trang.
