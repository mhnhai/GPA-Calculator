import { useEffect, useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { announcementAPI } from '../api/axios';
import { hasUnread } from '../utils/announcements';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  Bell,
  LayoutDashboard,
  Table,
  Target,
  LogOut,
  MessageCircle,
  GraduationCap,
  User,
  Sun,
  Moon
} from 'lucide-react';

const navItems = [
  { path: '/dashboard', label: 'Bảng điểm', icon: LayoutDashboard },
  { path: '/goal', label: 'Mục tiêu', icon: Target },
  { path: '/grade-table', label: 'Bảng quy đổi', shortLabel: 'Quy đổi', icon: Table },
  { path: '/announcements', label: 'Thông báo', icon: Bell },
  { path: '/profile', label: 'Hồ sơ', icon: User },
];

function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  // Trang chi tiết học kỳ thuộc mục "Bảng điểm".
  const isActive = (path) =>
    location.pathname === path ||
    (path === '/dashboard' && location.pathname.startsWith('/semester/'));

  const [announcements, setAnnouncements] = useState([]);

  const fetchAnnouncements = async () => {
    try {
      const response = await announcementAPI.getAll();
      setAnnouncements(response.data);
    } catch {
      // Chỉ dùng cho chấm báo mới; trang Thông báo tự báo lỗi.
    }
  };

  // Tải lại khi chuyển trang để thấy thông báo mới.
  useEffect(() => {
    fetchAnnouncements();
  }, [location.pathname]);

  const showDot =
    location.pathname !== '/announcements' && hasUnread(user?.username, announcements);

  const renderDot = (path, position) =>
    path === '/announcements' &&
    showDot && (
      <span className={`absolute h-2 w-2 rounded-full bg-danger ring-1 ring-board-fg ${position}`}>
        <span className="sr-only">Có thông báo mới</span>
      </span>
    );

  const themeLabel = theme === 'dark' ? 'Chuyển sang sáng' : 'Chuyển sang tối';

  return (
    <div className="min-h-screen">
      <header className="board sticky top-0 z-40">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-4">
          <Link to="/dashboard" className="flex items-center gap-2 rounded text-base font-extrabold [font-stretch:80%]">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
            GPA Calculator
          </Link>

          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive(item.path) ? 'page' : undefined}
                className={`relative whitespace-nowrap rounded px-2.5 py-1.5 font-semibold transition-colors duration-150 ${
                  isActive(item.path)
                    ? 'bg-highlight text-highlight-fg'
                    : 'text-board-muted hover:bg-board-hover hover:text-board-fg'
                }`}
              >
                {item.label}
                {renderDot(item.path, 'right-0.5 top-0.5')}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <Link
              to="/contact"
              aria-current={isActive('/contact') ? 'page' : undefined}
              className={`btn-icon-board ${
                isActive('/contact') ? 'bg-highlight text-highlight-fg hover:bg-highlight hover:text-highlight-fg' : ''
              }`}
              title="Liên hệ"
              aria-label="Liên hệ"
            >
              <MessageCircle className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="btn-icon-board"
              title={themeLabel}
              aria-label={themeLabel}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              to="/profile"
              className="hidden max-w-[14rem] truncate rounded px-2 py-1.5 text-board-muted transition-colors hover:bg-board-hover hover:text-board-fg lg:block"
            >
              {user?.full_name || user?.username}
            </Link>
            <button
              type="button"
              onClick={logout}
              className="btn-icon-board"
              title="Đăng xuất"
              aria-label="Đăng xuất"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-12">
        <Outlet />
      </main>

      {/* Tab đáy trên điện thoại */}
      <nav
        aria-label="Điều hướng chính"
        className="board fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              aria-current={isActive(item.path) ? 'page' : undefined}
              className={`relative flex h-14 flex-col items-center justify-center gap-1 text-xs font-semibold ${
                isActive(item.path) ? 'bg-highlight text-highlight-fg' : 'text-board-muted'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              {item.shortLabel ?? item.label}
              {renderDot(item.path, 'left-1/2 top-1.5 ml-2')}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export default Layout;
