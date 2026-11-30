import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../api/axios';
import notify from '../utils/notify';
import { Loader2 } from 'lucide-react';
import Spinner from '../components/Spinner';
import { getErrorMessage } from '../utils/errors';

function Profile() {
  const { user, updateUser } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setEmail(user.email || '');
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      notify.warning('Email không được để trống');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await authAPI.updateProfile({
        full_name: fullName.trim() || null,
        email: email.trim(),
      });
      updateUser(res.data);
      notify.success('Cập nhật hồ sơ thành công');
    } catch (error) {
      notify.error(getErrorMessage(error, 'Cập nhật hồ sơ thất bại'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!oldPassword || !newPassword || !confirmPassword) {
      notify.warning('Vui lòng nhập đầy đủ thông tin mật khẩu');
      return;
    }
    if (newPassword.length < 6) {
      notify.warning('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }
    if (newPassword !== confirmPassword) {
      notify.warning('Mật khẩu xác nhận không khớp');
      return;
    }
    setSavingPassword(true);
    try {
      await authAPI.changePassword({
        old_password: oldPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      notify.success('Đổi mật khẩu thành công');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      notify.error(getErrorMessage(error, 'Đổi mật khẩu thất bại'));
    } finally {
      setSavingPassword(false);
    }
  };

  if (!user) {
    return <Spinner />;
  }

  // Thông tin chỉ xem, không sửa được.
  const accountInfo = [
    { label: 'Tên đăng nhập', value: user.username || '' },
    {
      label: 'Khóa học',
      value: user.cohort
        ? `${user.cohort.code}${user.cohort.name ? ` - ${user.cohort.name}` : ''}`
        : 'Chưa gán',
    },
    { label: 'Ngành học', value: user.major?.name || 'Chưa gán' },
  ];

  return (
    <div className="max-w-2xl space-y-5 md:space-y-6">
      <h1 className="page-title">Hồ sơ</h1>

      <section className="panel">
        <h2 className="section-title border-b border-line p-4">Thông tin cá nhân</h2>

        <dl className="divide-y divide-line border-b border-line">
          {accountInfo.map((item) => (
            <div key={item.label} className="flex flex-wrap justify-between gap-x-4 px-4 py-2.5">
              <dt className="text-fg-muted">{item.label}</dt>
              <dd className="break-words font-medium">{item.value}</dd>
            </div>
          ))}
        </dl>

        <form onSubmit={handleSaveProfile} className="space-y-4 p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-name" className="field-label">
                Họ và tên
              </label>
              <input
                id="profile-name"
                type="text"
                className="input-field"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Văn A"
                autoComplete="name"
              />
            </div>
            <div>
              <label htmlFor="profile-email" className="field-label">
                Email
              </label>
              <input
                id="profile-email"
                type="email"
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
            Lưu thay đổi
          </button>
        </form>
      </section>

      <section className="panel">
        <h2 className="section-title border-b border-line p-4">Đổi mật khẩu</h2>

        <form onSubmit={handleChangePassword} className="max-w-sm space-y-4 p-4">
          <div>
            <label htmlFor="old-password" className="field-label">
              Mật khẩu cũ
            </label>
            <input
              id="old-password"
              type="password"
              className="input-field"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              placeholder="Nhập mật khẩu hiện tại"
              autoComplete="current-password"
            />
          </div>
          <div>
            <label htmlFor="new-password" className="field-label">
              Mật khẩu mới
            </label>
            <input
              id="new-password"
              type="password"
              className="input-field"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Ít nhất 6 ký tự"
              autoComplete="new-password"
            />
          </div>
          <div>
            <label htmlFor="confirm-password" className="field-label">
              Nhập lại mật khẩu mới
            </label>
            <input
              id="confirm-password"
              type="password"
              className="input-field"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              autoComplete="new-password"
            />
          </div>
          <button type="submit" disabled={savingPassword} className="btn-primary">
            {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
            Đổi mật khẩu
          </button>
        </form>
      </section>
    </div>
  );
}

export default Profile;
