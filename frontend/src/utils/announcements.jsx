/** Tiện ích cho thông báo: tự nhận liên kết, định dạng ngày, đánh dấu đã xem. */

const URL_PATTERN = /(https?:\/\/[^\s<>"]+)/g;
const TRAILING_PUNCTUATION = /[.,;:!?)\]}'”’]+$/;

/** Chia văn bản thành chữ thường và liên kết; không chèn HTML. */
export function linkify(text) {
  // split với nhóm bắt giữ: phần tử lẻ là URL.
  return text.split(URL_PATTERN).map((part, index) => {
    if (index % 2 === 0) return part;
    const tail = part.match(TRAILING_PUNCTUATION)?.[0] ?? '';
    const url = part.slice(0, part.length - tail.length);
    return (
      <span key={index}>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all font-semibold underline underline-offset-4 hover:decoration-2"
        >
          {url}
        </a>
        {tail}
      </span>
    );
  });
}

/** Thời điểm thông báo bắt đầu xuất hiện với người dùng. */
const publishedTime = (item) =>
  Math.max(Date.parse(item.created_at), item.starts_at ? Date.parse(item.starts_at) : 0);

export const formatPublishedDate = (item) =>
  new Date(publishedTime(item)).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

const seenKey = (username) => `announcements_seen_at:${username}`;

const getSeenAt = (username) => Number(localStorage.getItem(seenKey(username))) || 0;

/** Ghi mốc đã xem theo thời gian của máy chủ, không phụ thuộc đồng hồ máy người dùng. */
export function markSeen(username, items) {
  const latest = Math.max(getSeenAt(username), ...items.map(publishedTime));
  localStorage.setItem(seenKey(username), String(latest));
}

export function hasUnread(username, items) {
  const seenAt = getSeenAt(username);
  return items.some((item) => publishedTime(item) > seenAt);
}
