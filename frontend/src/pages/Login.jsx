import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import notify from '../utils/notify';
import { getErrorMessage } from '../utils/errors';
import { Loader2 } from 'lucide-react';
import PasswordInput from '../components/PasswordInput';
import AuthShell from '../components/AuthShell';
import AnnouncementCard from '../components/AnnouncementCard';
import { announcementAPI } from '../api/axios';
import { CONTACTS } from '../utils/contact';

const MAX_LOGIN_ANNOUNCEMENTS = 3;

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [announcements, setAnnouncements] = useState([]);

  const fetchAnnouncements = async () => {
    try {
      const response = await announcementAPI.getPublic();
      setAnnouncements(response.data.slice(0, MAX_LOGIN_ANNOUNCEMENTS));
    } catch {
      // Thông báo chỉ là phụ: lỗi thì không làm phiền người đang đăng nhập.
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      notify.warning('Vui lòng nhập đầy đủ thông tin');
      return;
    }

    setLoading(true);
    try {
      await login(username, password);
      notify.success('Đăng nhập thành công!');
      navigate('/dashboard');
    } catch (error) {
      notify.error(getErrorMessage(error, 'Đăng nhập thất bại'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Đăng nhập"
      description="Xem GPA và quản lý điểm số của bạn."
      aside={
        announcements.length > 0 && (
          <section aria-label="Thông báo" className="mt-6 space-y-4">
            {announcements.map((announcement) => (
              <AnnouncementCard key={announcement.id} announcement={announcement} tone="board" />
            ))}
          </section>
        )
      }
      bottom={
        <section aria-label="Liên hệ" className="mt-6 border-t border-line pt-4">
          <h2 className="text-fg-muted">Liên hệ</h2>
          <ul className="mt-2 space-y-1">
            {CONTACTS.map(({ id, value, action, href, icon: Icon }) => (
              <li key={id}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={action}
                  aria-label={`${action}: ${value}`}
                  className="inline-flex min-h-9 items-center gap-2 rounded font-semibold text-link hover:underline"
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="break-all">{value}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      }
      footer={
        <>
          Chưa có tài khoản?{' '}
          <Link to="/register" className="link">
            Đăng ký ngay
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
        <div>
          <label htmlFor="login-username" className="field-label">
            Tên đăng nhập
          </label>
          <input
            id="login-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="input-field"
            name="username"
            autoComplete="username"
            placeholder="Nhập tên đăng nhập"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <label htmlFor="login-password" className="text-sm font-medium">
              Mật khẩu
            </label>
            <Link to="/forgot-password" className="link">
              Quên mật khẩu?
            </Link>
          </div>
          <PasswordInput
            id="login-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            name="password"
            autoComplete="current-password"
            placeholder="Nhập mật khẩu"
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Đăng nhập
        </button>
      </form>
    </AuthShell>
  );
}

export default Login;
