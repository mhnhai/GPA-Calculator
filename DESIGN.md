---
name: GPA Calculator
description: Sổ điểm tối giản, sắc nét cho sinh viên, sáng và tối.
colors:
  canvas: "#f8f8fa"
  surface: "#ffffff"
  subtle: "#f1f1f4"
  line: "#e4e4e9"
  line-strong: "#d0d0d8"
  control: "#8a8a96"
  fg: "#18181d"
  fg-muted: "#5a5a66"
  accent: "#4f46e5"
  accent-hover: "#4338ca"
  accent-fg: "#ffffff"
  accent-text: "#4338ca"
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
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "3.75rem"
    fontWeight: 600
    lineHeight: 1
  title:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
  body:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
  label:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
spacing:
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-fg}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "0 14px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.fg}"
    rounded: "{rounded.md}"
    height: "36px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.fg}"
    rounded: "{rounded.md}"
    height: "36px"
---

# Design System: GPA Calculator

## Overview

**Creative North Star: "Sổ điểm đọc trong một lần liếc"**

Giao diện tối giản theo tinh thần Linear và Notion: nền trung tính, viền 1px, một màu nhấn chàm. Mỗi màn hình mở đầu bằng con số cần xem, sau đó là bảng hàng dày. Không dùng gradient, kính mờ hay bóng phát sáng.

**Key Characteristics:**
- Số lớn bằng chữ đơn cách, phần còn lại yên tĩnh.
- Bảng thật thay cho lưới thẻ.
- Điện thoại là màn hình chính.

## Colors

Giá trị trong phần đầu file là theme sáng. Theme tối đổi cùng tên token trong `frontend/src/index.css`, đây là nguồn chuẩn.

### Primary
- **Chàm** (`accent`, `accent-text`): hành động chính, mục đang chọn, liên kết, viền focus.

### Neutral
- `canvas` nền trang, `surface` khối và thanh điều hướng, `subtle` hover và dòng tổng.
- `line` chia hàng, `line-strong` viền nổi, `control` viền ô nhập.
- `fg` chữ chính, `fg-muted` chữ phụ.

### Điểm và trạng thái
- Tám màu `grade-*` cho điểm chữ, nền là chính màu đó ở 10%, viền 30%.
- `danger` cho xóa và lỗi, `success` cho thành công, `warning` cho cảnh báo.

### Named Rules
**Quy tắc màu có nghĩa.** Ngoài màu nhấn, màu chỉ xuất hiện khi nói về điểm hoặc trạng thái, và luôn đi kèm chữ.

## Typography

**Body Font:** IBM Plex Sans (system-ui)
**Mono Font:** IBM Plex Mono (ui-monospace)

### Hierarchy
- **Số chính** (600, 3.75rem): GPA tích lũy; GPA học kỳ dùng 2.25rem.
- **Tiêu đề trang** (600, 1.25rem); trang đăng nhập dùng 1.5rem.
- **Nội dung** (400–500, 0.875rem). Ô nhập 1rem trên điện thoại để iOS không phóng to.
- **Đầu cột và ghi chú** (500, 0.75rem).

### Named Rules
**Quy tắc chữ số.** Điểm, GPA, tín chỉ và mã học phần dùng chữ đơn cách, số thẳng cột.

## Layout

Một cột, rộng tối đa 64rem, lề 16px. Thanh trên cao 48px. Dưới 768px, điều hướng chuyển thành 3 tab đáy cao 56px, có chừa safe-area. Dưới 640px, bảng ẩn cột phụ và đưa thông tin xuống dưới tên; nút cao 40px. Khoảng cách giữa các khối 20–32px.

## Elevation & Depth

Phẳng. Phân lớp bằng sắc độ và viền 1px. Chỉ hộp thoại có bóng đổ, trên lớp phủ đen 50%.

## Shapes

Nhãn 4px, nút và ô nhập 6px, khối 8px, hộp thoại 12px.

## Components

### Buttons
Chính (nền chàm), phụ (viền), mờ (chỉ chữ), và nút biểu tượng 32–36px. Đổi màu trong 150ms, không nhấc lên. Nút biểu tượng luôn có `aria-label`.

### Panel và bảng
Khối viền 1px, đầu khối chứa tiêu đề và hành động. Hàng chia bằng `line`, hover nền `subtle`. Dải số liệu là một khối chia ô.

### Inputs
Viền `control`, focus đổi viền sang chàm kèm quầng 30%. Ô bị khóa nền `subtle`.

### Combobox
Ô nhập kèm mũi tên; danh sách mở ngay dưới ô, trong luồng, cao tối đa 14rem. Gõ để lọc không phân biệt dấu, chỉ chọn được giá trị trong danh sách. Mục đang trỏ nền `subtle`, mục bị khóa chữ phụ kèm lý do.

### Hộp thoại
Giữa màn hình trên máy tính, trượt từ đáy trên điện thoại (200ms). Đóng bằng Esc, bấm nền hoặc nút đóng; focus trở về nút đã mở.

### Thông báo
Nổi giữa cạnh trên, nền `surface`, viền và biểu tượng theo trạng thái: thành công, lỗi, cảnh báo, thông tin (màu chàm), đang xử lý. Có nút đóng; lỗi và cảnh báo hiện 5 giây.

### Navigation
Mục đang chọn: nền `subtle` ở thanh trên, chữ chàm ở tab đáy.

### GPA đếm số
Khi dữ liệu đổi, số chạy đến giá trị mới trong 400ms; đứng yên nếu máy bật giảm chuyển động.

## Do's and Don'ts

### Do:
- **Do** dùng token màu để cả hai theme tự đúng.
- **Do** đặt con số chính ở đầu màn hình.
- **Do** hiện "—" khi chưa có tín chỉ.

### Don't:
- **Don't** dùng gradient, kính mờ, chữ gradient, bóng phát sáng.
- **Don't** bọc mỗi số liệu trong một thẻ có biểu tượng.
- **Don't** animate khi tải trang.
