# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Sinh viên đại học dùng tiếng Việt, tự nhập và theo dõi điểm của mình, thường xem trên điện thoại. Câu hỏi chính: "GPA tích lũy của tôi là bao nhiêu?" và "Học kỳ này môn nào kéo điểm xuống?".

## Product Purpose

Tính GPA học kỳ và GPA tích lũy theo thang 4 từ danh sách môn học, tín chỉ và điểm chữ. Thành công là sinh viên thấy đúng con số cần xem ngay khi mở app và nhập điểm không nhầm.

## Positioning

Có sẵn kho môn học theo chương trình đào tạo: chọn nhiều môn rồi thêm vào học kỳ một lần.

## Operating Context

- Quản lý học kỳ (năm học, học kỳ 1–3) và môn học trong từng học kỳ.
- Tra bảng quy đổi thang 10 sang điểm chữ và thang 4.
- Hồ sơ: họ tên, email, mật khẩu; khóa và ngành chỉ xem.
- Đăng ký, đăng nhập, đặt lại mật khẩu bằng OTP gửi qua email.

## Capabilities and Constraints

- React 18, Vite, Tailwind 3, framer-motion, lucide-react, react-hot-toast; API FastAPI.
- Điểm do người dùng tự nhập; GPA do API tính.
- Người dùng không cần nhập 24TC gồm 8TC GDQP, 10TC AVCB, 3TC Thể chất, 3TC Tin học.
- Thuật ngữ thống nhất: Học kỳ, Môn học, Mã học phần, Tín chỉ, Điểm chữ, GPA tích lũy, GPA học kỳ.
- Toàn bộ chữ hiển thị viết tiếng Việt có dấu.

## Brand Commitments

- Tên: GPA Calculator.
- Người dùng đã chốt (2026-12-02), thay hướng tối giản ngày 2026-11-30: "bảng đen học đường" tông navy, dải navy chứa số chính, bảng điểm tương phản cao, vàng dạ quang chỉ cho vị trí đang đứng; góc vuông, không gradient, có sáng và tối; font Archivo; thanh trên trên desktop và 4 tab đáy trên điện thoại; GPA lăn từng chữ số khi đổi; nhập điểm bằng bàn phím.

## Product Principles

- Con số người dùng cần xem đứng đầu mỗi màn hình.
- Điểm chữ luôn hiện kèm ký tự, không chỉ dựa vào màu.
- Thao tác thêm, sửa, xóa dùng cùng một cách ở mọi màn hình.
- Điện thoại là màn hình chính, không phải bản thu nhỏ.

## Accessibility & Inclusion

Tương phản đạt WCAG AA ở cả hai theme, dùng được bằng bàn phím, tôn trọng cài đặt giảm chuyển động.
