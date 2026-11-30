import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { cohortAPI, majorAPI } from '../api/axios';
import notify from '../utils/notify';
import { Loader2 } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { getErrorMessage } from '../utils/errors';

function Required() {
  return (
    <span className="text-danger" aria-hidden="true">
      {' '}*
    </span>
  );
}

function Register() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    full_name: '',
    password: '',
    confirmPassword: '',
    cohort_id: '',
    major_id: '',
  });
  const [cohorts, setCohorts] = useState([]);
  const [majors, setMajors] = useState([]);
  const [cohortsLoading, setCohortsLoading] = useState(true);
  const [majorsLoading, setMajorsLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const loadCohorts = async () => {
      setCohortsLoading(true);
      try {
        const cohortRes = await cohortAPI.getAll();
        setCohorts(cohortRes.data || []);
      } catch (error) {
        notify.error('Không tải được danh sách khóa học');
      } finally {
        setCohortsLoading(false);
      }
    };
    loadCohorts();
  }, []);

  useEffect(() => {
    const loadMajorsByCohort = async () => {
      if (!formData.cohort_id) {
        setMajors([]);
        return;
      }
      setMajorsLoading(true);
      try {
        const majorRes = await majorAPI.getAll({
          majorType: 'specific',
          cohortId: Number(formData.cohort_id),
        });
        setMajors(majorRes.data || []);
      } catch (error) {
        setMajors([]);
        notify.error('Không tải được ngành học của khóa này');
      } finally {
        setMajorsLoading(false);
      }
    };
    loadMajorsByCohort();
  }, [formData.cohort_id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'cohort_id') {
      setFormData({ ...formData, cohort_id: value, major_id: '' });
      return;
    }
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.username || !formData.email || !formData.password) {
      notify.warning('Vui lòng nhập đầy đủ thông tin bắt buộc');
      return;
    }

    if (!formData.cohort_id || !formData.major_id) {
      notify.warning('Vui lòng chọn khóa học và ngành học');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      notify.warning('Mật khẩu xác nhận không khớp');
      return;
    }

    if (formData.password.length < 6) {
      notify.warning('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }

    setLoading(true);
    try {
      await register({
        username: formData.username,
        email: formData.email,
        full_name: formData.full_name || null,
        password: formData.password,
        cohort_id: Number(formData.cohort_id),
        major_id: Number(formData.major_id),
      });
      notify.success('Đăng ký thành công! Vui lòng đăng nhập.');
      navigate('/login');
    } catch (error) {
      notify.error(getErrorMessage(error, 'Đăng ký thất bại'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Tạo tài khoản"
      description={
        <>
          Các mục có dấu <span className="text-danger">*</span> là bắt buộc.
        </>
      }
      footer={
        <>
          Đã có tài khoản?{' '}
          <Link to="/login" className="link">
            Đăng nhập
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="register-username" className="field-label">
            Tên đăng nhập<Required />
          </label>
          <input
            id="register-username"
            type="text"
            name="username"
            value={formData.username}
            onChange={handleChange}
            className="input-field"
            placeholder="Nhập tên đăng nhập"
            autoComplete="username"
            aria-required="true"
          />
        </div>

        <div>
          <label htmlFor="register-email" className="field-label">
            Email<Required />
          </label>
          <input
            id="register-email"
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className="input-field"
            placeholder="example@email.com"
            autoComplete="email"
            aria-required="true"
          />
        </div>

        <div>
          <label htmlFor="register-name" className="field-label">
            Họ và tên
          </label>
          <input
            id="register-name"
            type="text"
            name="full_name"
            value={formData.full_name}
            onChange={handleChange}
            className="input-field"
            placeholder="Nguyễn Văn A"
            autoComplete="name"
          />
        </div>

        <div>
          <label htmlFor="register-cohort" className="field-label">
            Khóa học<Required />
          </label>
          <select
            id="register-cohort"
            name="cohort_id"
            value={formData.cohort_id}
            onChange={handleChange}
            className="input-field"
            disabled={cohortsLoading}
            required
          >
            <option value="">
              {cohortsLoading ? 'Đang tải...' : 'Chọn khóa học'}
            </option>
            {cohorts.map((cohort) => (
              <option key={cohort.id} value={cohort.id}>
                {cohort.code}
                {cohort.name ? ` - ${cohort.name}` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="register-major" className="field-label">
            Ngành học<Required />
          </label>
          <select
            id="register-major"
            name="major_id"
            value={formData.major_id}
            onChange={handleChange}
            className="input-field"
            disabled={!formData.cohort_id || majorsLoading}
            required
          >
            <option value="">
              {!formData.cohort_id
                ? 'Chọn khóa học trước'
                : majorsLoading
                  ? 'Đang tải ngành...'
                  : majors.length === 0
                    ? 'Khóa này chưa có ngành'
                    : 'Chọn ngành học'}
            </option>
            {majors.map((major) => (
              <option key={major.id} value={major.id}>
                {major.name}
                {major.code ? ` (${major.code})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="register-password" className="field-label">
            Mật khẩu<Required />
          </label>
          <input
            id="register-password"
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            className="input-field"
            placeholder="Ít nhất 6 ký tự"
            autoComplete="new-password"
            aria-required="true"
          />
        </div>

        <div>
          <label htmlFor="register-confirm" className="field-label">
            Xác nhận mật khẩu<Required />
          </label>
          <input
            id="register-confirm"
            type="password"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            className="input-field"
            placeholder="Nhập lại mật khẩu"
            autoComplete="new-password"
            aria-required="true"
          />
        </div>

        <button
          type="submit"
          disabled={loading || cohortsLoading || majorsLoading}
          className="btn-primary w-full"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Đăng ký
        </button>
      </form>
    </AuthShell>
  );
}

export default Register;
