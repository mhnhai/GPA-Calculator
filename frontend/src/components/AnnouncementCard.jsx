import { useState } from 'react';
import { AlertTriangle, Info, Megaphone, Pin } from 'lucide-react';
import { formatPublishedDate, linkify } from '../utils/announcements';

const LEVELS = {
  info: { label: 'Thông tin', icon: Info, color: 'text-link', boardColor: 'text-board-muted' },
  warning: { label: 'Lưu ý', icon: AlertTriangle, color: 'text-warning', boardColor: 'text-highlight' },
  important: { label: 'Quan trọng', icon: Megaphone, color: 'text-danger', boardColor: 'text-highlight' },
};

/**
 * Một thông báo. tone="board" dùng trên dải navy ở trang đăng nhập:
 * nội dung dài được thu gọn để không đẩy biểu mẫu xuống quá xa.
 */
function AnnouncementCard({ announcement, tone = 'sheet' }) {
  const onBoard = tone === 'board';
  const level = LEVELS[announcement.level] ?? LEVELS.info;
  const Icon = level.icon;
  const isLong =
    announcement.content.length > 140 || announcement.content.split('\n').length > 3;
  const [expanded, setExpanded] = useState(false);
  const muted = onBoard ? 'text-board-muted' : 'text-fg-muted';
  const Title = onBoard ? 'h3' : 'h2';

  return (
    <article className={onBoard ? 'border-t border-board-muted/40 pt-3' : 'sheet pb-6 pt-3'}>
      <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold ${muted}`}>
        <span
          className={`inline-flex items-center gap-1.5 ${onBoard ? level.boardColor : level.color}`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {level.label}
        </span>
        {announcement.pinned && (
          <span className="inline-flex items-center gap-1">
            <Pin className="h-3.5 w-3.5" aria-hidden="true" />
            Đã ghim
          </span>
        )}
        <span className="num">{formatPublishedDate(announcement)}</span>
      </div>
      <Title className={`mt-1.5 break-words font-bold ${onBoard ? 'text-sm' : 'text-lg'}`}>
        {announcement.title}
      </Title>
      <p
        className={`mt-1 whitespace-pre-line break-words ${muted} ${
          onBoard ? 'max-w-prose' : 'md:text-justify'
        } ${onBoard && isLong && !expanded ? 'line-clamp-3' : ''}`}
      >
        {linkify(announcement.content)}
      </p>
      {onBoard && isLong && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className="mt-1 rounded font-semibold underline underline-offset-4"
        >
          {expanded ? 'Thu gọn' : 'Xem thêm'}
        </button>
      )}
    </article>
  );
}

export default AnnouncementCard;
