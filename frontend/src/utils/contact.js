import { Facebook, Mail } from 'lucide-react';

export const CONTACT_EMAIL = 'maihangocha@gmail.com';

/** Dùng chung cho trang đăng nhập và trang Liên hệ, đổi thông tin thì sửa ở đây. */
export const CONTACTS = [
  {
    id: 'email',
    label: 'Email',
    value: CONTACT_EMAIL,
    action: 'Gửi email',
    // Mở thẳng trang soạn thư của Gmail, không cần máy cài ứng dụng thư.
    href: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}`,
    icon: Mail,
  },
  {
    id: 'facebook',
    label: 'Facebook',
    value: 'facebook.com/is.819',
    action: 'Mở Facebook',
    href: 'https://www.facebook.com/is.819',
    icon: Facebook,
  },
];
