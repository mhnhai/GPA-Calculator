import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import notify from '../utils/notify';
import { getErrorMessage } from '../utils/errors';
import { Loader2 } from 'lucide-react';
import AuthShell from '../components/AuthShell';

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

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
          <input
            id="login-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field"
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
