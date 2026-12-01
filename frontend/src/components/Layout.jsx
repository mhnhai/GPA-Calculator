import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  LayoutDashboard,
  Table,
  Target,
  LogOut,
  GraduationCap,
  User,
  Sun,
  Moon
} from 'lucide-react';

const navItems = [
  { path: '/dashboard', label: 'Bảng điểm', icon: LayoutDashboard },
  { path: '/goal', label: 'Mục tiêu', icon: Target },
  { path: '/grade-table', label: 'Bảng quy đổi', icon: Table },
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

  const themeLabel = theme === 'dark' ? 'Chuyển sang sáng' : 'Chuyển sang tối';

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line bg-surface">
        <div className="mx-auto flex h-12 max-w-5xl items-center gap-6 px-4">
          <Link to="/dashboard" className="flex items-center gap-2 rounded font-semibold">
            <GraduationCap className="h-5 w-5 text-accent-text" aria-hidden="true" />
            GPA Calculator
          </Link>

          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive(item.path) ? 'page' : undefined}
                className={`rounded-md px-2.5 py-1.5 font-medium transition-colors duration-150 ${
                  isActive(item.path)
                    ? 'bg-subtle text-fg'
                    : 'text-fg-muted hover:bg-subtle hover:text-fg'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={toggleTheme}
              className="btn-icon"
              title={themeLabel}
              aria-label={themeLabel}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              to="/profile"
              className="hidden max-w-[14rem] truncate rounded-md px-2 py-1.5 text-fg-muted transition-colors hover:bg-subtle hover:text-fg md:block"
            >
              {user?.full_name || user?.username}
            </Link>
            <button
              type="button"
              onClick={logout}
              className="btn-icon hover:text-danger"
              title="Đăng xuất"
              aria-label="Đăng xuất"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-5 md:pb-12 md:pt-8">
        <Outlet />
      </main>

      {/* Tab đáy trên điện thoại */}
      <nav
        aria-label="Điều hướng chính"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              aria-current={isActive(item.path) ? 'page' : undefined}
              className={`flex h-14 flex-col items-center justify-center gap-1 text-xs font-medium ${
                isActive(item.path) ? 'text-accent-text' : 'text-fg-muted'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export default Layout;
