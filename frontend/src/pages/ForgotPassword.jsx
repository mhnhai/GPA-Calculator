import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../api/axios';
import notify from '../utils/notify';
import { Loader2 } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { getErrorMessage } from '../utils/errors';

function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1 email, 2 otp, 3 new password
  const [email, setEmail] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const stepTitle = useMemo(() => {
    if (step === 1) return 'Quên mật khẩu';
    if (step === 2) return 'Nhập mã OTP';
    return 'Tạo mật khẩu mới';
  }, [step]);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      notify.warning('Vui lòng nhập email');
      return;
    }
    setLoading(true);
    try {
      const res = await authAPI.forgotPassword(email.trim());
      setMaskedEmail(res.data.masked_email);
      notify.success(res.data.message || 'Đã gửi mã OTP');
      setStep(2);
    } catch (error) {
      notify.error(getErrorMessage(error, 'Không gửi được OTP'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      notify.warning('OTP phải gồm đúng 6 chữ số');
      return;
    }
    setLoading(true);
    try {
      const res = await authAPI.verifyOtp(email.trim(), otp);
      setResetToken(res.data.reset_token);
      notify.success('Xác thực OTP thành công');
      setStep(3);
    } catch (error) {
      notify.error(getErrorMessage(error, 'OTP không đúng'));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      notify.warning('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }
    if (newPassword !== confirmPassword) {
      notify.warning('Mật khẩu xác nhận không khớp');
      return;
    }
    setLoading(true);
    try {
      await authAPI.resetPassword({
        reset_token: resetToken,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      notify.success('Đặt lại mật khẩu thành công. Vui lòng đăng nhập.');
      navigate('/login');
    } catch (error) {
      notify.error(getErrorMessage(error, 'Đặt lại mật khẩu thất bại'));
    } finally {
      setLoading(false);
    }
  };

  const spinner = loading && <Loader2 className="h-4 w-4 animate-spin" />;

  return (
    <AuthShell
      title={stepTitle}
      description={
        <>
          {step === 1 && 'Nhập email đã đăng ký để nhận mã OTP.'}
          {step === 2 && `Đã gửi mã tới ${maskedEmail || 'email của bạn'}.`}
          {step === 3 && 'Nhập mật khẩu mới cho tài khoản của bạn.'}
        </>
      }
      footer={
        <Link to="/login" className="link">
          Quay lại đăng nhập
        </Link>
      }
    >
      {step === 1 && (
        <form onSubmit={handleSendOtp} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="field-label">Email</label>
            <input
              id="reset-email"
              type="email"
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              autoComplete="email"
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {spinner}
            Gửi mã OTP
          </button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div>
            <label htmlFor="reset-otp" className="field-label">Mã OTP 6 số</label>
            <input
              id="reset-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className="input-field num text-center text-xl tracking-[0.4em] sm:text-xl"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              aria-describedby="reset-otp-hint"
              required
            />
            <p id="reset-otp-hint" className="mt-1.5 text-xs text-fg-muted">
              Mã có hiệu lực trong 5 phút
            </p>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {spinner}
            Xác nhận OTP
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleSendOtp}
            className="btn-ghost w-full"
          >
            Gửi lại mã
          </button>
        </form>
      )}

      {step === 3 && (
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <label htmlFor="reset-password" className="field-label">Mật khẩu mới</label>
            <input
              id="reset-password"
              type="password"
              className="input-field"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Ít nhất 6 ký tự"
              autoComplete="new-password"
              required
            />
          </div>
          <div>
            <label htmlFor="reset-confirm" className="field-label">Xác nhận mật khẩu mới</label>
            <input
              id="reset-confirm"
              type="password"
              className="input-field"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu"
              autoComplete="new-password"
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {spinner}
            Đặt lại mật khẩu
          </button>
        </form>
      )}
    </AuthShell>
  );
}

export default ForgotPassword;
