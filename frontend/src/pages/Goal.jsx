import { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, Trash2, X } from 'lucide-react';
import { goalAPI } from '../api/axios';
import notify from '../utils/notify';
import { getErrorMessage } from '../utils/errors';
import { CLASSIFICATIONS } from '../utils/grades';
import GradeBadge from '../components/GradeBadge';
import Spinner from '../components/Spinner';

const formatGpa = (value) => (value === null ? '—' : value.toFixed(2));

const toForm = (goal) => ({
  target: goal.target_gpa === null ? '' : String(goal.target_gpa),
  total: goal.total_credits === null ? '' : String(goal.total_credits),
});

function CourseList({ courses }) {
  return (
    <ul className="divide-y divide-line">
      {courses.map((course) => (
        <li key={course.course_code} className="flex items-center gap-3 py-2">
          <GradeBadge letter={course.letter_grade} />
          <span className="min-w-0 flex-1">
            {course.course_name}
            <span className="num ml-2 text-xs text-fg-muted">{course.course_code}</span>
          </span>
          <span className="num whitespace-nowrap text-fg-muted">{course.credits} TC</span>
        </li>
      ))}
    </ul>
  );
}

/** Khi không đạt được mục tiêu: GPA tối đa và các môn nên cải thiện. */
function Shortfall({ goal }) {
  const { improvements } = goal;
  return (
    <section className="rounded-lg border border-warning/30 bg-warning/10 p-4">
      <h2 className="section-title flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
        Không đạt được {formatGpa(goal.target_gpa)} nếu chỉ học các môn còn lại
      </h2>
      <p className="mt-2">
        {goal.status === 'unreachable' ? 'GPA tối đa khi mọi môn còn lại đạt A: ' : 'GPA hiện có: '}
        <span className="num font-semibold">{formatGpa(goal.max_gpa)}</span>
      </p>
      {improvements.length === 0 ? (
        <p className="mt-1 text-fg-muted">Không có môn D hoặc D+ nào để cải thiện.</p>
      ) : (
        <>
          <p className="mt-1">
            {goal.improvement_enough
              ? 'Học cải thiện các môn sau lên A thì đạt được mục tiêu, GPA tối đa '
              : 'Cải thiện mọi môn D, D+ lên A vẫn chưa đủ, GPA tối đa '}
            <span className="num font-semibold">{formatGpa(goal.improved_max_gpa)}</span>.
          </p>
          <div className="mt-3 rounded-md border border-line bg-surface px-3">
            <CourseList courses={improvements} />
          </div>
        </>
      )}
    </section>
  );
}

/** Một môn còn lại: chọn điểm dự kiến, môn tự chọn có thể bỏ. */
function CourseRow({ course, gradeOptions, disabled, onGradeChange, onRemove }) {
  return (
    <li className="flex items-center gap-3 px-4 py-2">
      <div className="min-w-0 flex-1">
        <p>{course.course_name}</p>
        <p className="mt-0.5 text-xs text-fg-muted">
          <span className="num">
            {course.course_code} · {course.credits} TC
          </span>
          {course.retake && <span className="ml-2 text-warning">Học lại</span>}
        </p>
      </div>
      <span className="hidden sm:inline-flex">
        <GradeBadge letter={course.letter_grade} />
      </span>
      <select
        value={course.letter_grade}
        disabled={disabled}
        onChange={(e) => onGradeChange(course, e.target.value)}
        aria-label={`Điểm dự kiến của ${course.course_name}`}
        className="input-field num w-24 shrink-0"
      >
        {gradeOptions.map((option) => (
          <option key={option.letter} value={option.letter}>
            {option.letter} · {option.point.toFixed(1)}
          </option>
        ))}
      </select>
      {onRemove && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onRemove(course)}
          className="btn-icon hover:text-danger"
          title="Bỏ chọn"
          aria-label={`Bỏ chọn ${course.course_name}`}
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </li>
  );
}

function ElectiveGroup({ group, defaultGrade, onRemove, ...rowProps }) {
  const { disabled, onGradeChange } = rowProps;
  const selected = group.courses.filter((course) => course.selected);
  const options = group.courses.filter((course) => !course.selected);
  const needed = group.required_credits - group.earned_credits;

  return (
    <div className="border-t border-line">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 bg-subtle px-4 py-2">
        <h3 className="font-medium">
          {group.name}
          <span
            className={`num ml-2 text-xs font-normal ${
              group.selected_credits >= needed ? 'text-success' : 'text-fg-muted'
            }`}
          >
            đã chọn {group.selected_credits}/{needed} TC
          </span>
        </h3>
        {options.length > 0 && (
          <select
            value=""
            disabled={disabled}
            onChange={(e) => {
              const course = options.find((item) => item.course_code === e.target.value);
              if (course) onGradeChange(course, defaultGrade);
            }}
            aria-label={`Thêm môn tự chọn vào nhóm ${group.name}`}
            className="input-field w-full sm:w-72"
          >
            <option value="">Thêm môn tự chọn…</option>
            {options.map((course) => (
              <option key={course.course_code} value={course.course_code}>
                {course.course_code} - {course.course_name} ({course.credits} TC)
              </option>
            ))}
          </select>
        )}
      </div>
      {selected.length > 0 && (
        <ul className="divide-y divide-line">
          {selected.map((course) => (
            <CourseRow key={course.course_code} course={course} onRemove={onRemove} {...rowProps} />
          ))}
        </ul>
      )}
    </div>
  );
}

function RemainingCourses({ goal, onRemove, ...handlers }) {
  const { remaining_courses: courses, elective_groups: groups } = goal;
  const rowProps = { gradeOptions: goal.grade_options, ...handlers };

  return (
    <section className="panel overflow-hidden">
      <div className="p-4">
        <h2 className="section-title">Môn học còn lại</h2>
        <p className="mt-0.5 text-xs text-fg-muted">
          Đổi điểm dự kiến của từng môn để xem GPA tốt nghiệp thay đổi.
        </p>
      </div>
      {courses.length === 0 && groups.length === 0 ? (
        <p className="border-t border-line px-4 py-10 text-center text-fg-muted">
          {goal.default_total_credits === null
            ? 'Tài khoản chưa gắn ngành nên chưa có danh sách môn trong chương trình đào tạo.'
            : 'Bạn đã học hết các môn trong chương trình đào tạo.'}
        </p>
      ) : (
        <>
          {courses.length > 0 && (
            <ul className="divide-y divide-line border-t border-line">
              {courses.map((course) => (
                <CourseRow key={course.course_code} course={course} {...rowProps} />
              ))}
            </ul>
          )}
          {groups.map((group) => (
            <ElectiveGroup
              key={group.name}
              group={group}
              defaultGrade={goal.default_grade}
              onRemove={onRemove}
              {...rowProps}
            />
          ))}
        </>
      )}
    </section>
  );
}

/** Kết quả chính: GPA tốt nghiệp dự kiến theo điểm đang chọn. */
function Projection({ goal }) {
  const { projected_gpa: projected, projected_achieved: achieved } = goal;
  const unlisted = (goal.remaining_credits ?? 0) - goal.planned_credits;
  const Icon = achieved ? CheckCircle2 : AlertTriangle;

  return (
    <div aria-live="polite">
      <p className="font-medium text-fg-muted">GPA tốt nghiệp dự kiến</p>
      <p className="mt-1">
        <span className="num text-4xl font-semibold leading-none">{formatGpa(projected)}</span>
        <span className="num ml-2 text-lg text-fg-muted">/ 4.00</span>
      </p>
      {achieved !== null && (
        <p className={`mt-2 flex items-center gap-2 ${achieved ? 'text-success' : 'text-warning'}`}>
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          {achieved ? 'Đạt' : 'Chưa đạt'} mục tiêu {formatGpa(goal.target_gpa)}
        </p>
      )}
      {goal.status === 'no_target' && (
        <p className="mt-2 text-fg-muted">Lưu mục tiêu để so sánh.</p>
      )}
      {goal.status === 'missing_total' && (
        <p className="mt-2 text-warning">Nhập tổng tín chỉ tính GPA rồi lưu.</p>
      )}
      {unlisted > 0 && (
        <p className="mt-1 text-xs text-fg-muted">
          Tính trên các môn đang chọn, còn {unlisted} tín chỉ chưa chọn môn.
        </p>
      )}
    </div>
  );
}

function Goal() {
  const [goal, setGoal] = useState(null);
  const [form, setForm] = useState({ target: '', total: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchGoal = async ({ syncForm = false } = {}) => {
    try {
      const response = await goalAPI.get();
      setGoal(response.data);
      if (syncForm) setForm(toForm(response.data));
    } catch (error) {
      notify.error(getErrorMessage(error, 'Không thể tải mục tiêu GPA'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoal({ syncForm: true });
  }, []);

  const handleRetry = () => {
    setLoading(true);
    fetchGoal({ syncForm: true });
  };

  const handleGradeChange = async (course, letter) => {
    setSaving(true);
    try {
      const response = await goalAPI.saveCourse(course.course_code, letter);
      setGoal(response.data);
    } catch (error) {
      notify.error(getErrorMessage(error, 'Không thể lưu điểm dự kiến'));
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveCourse = async (course) => {
    setSaving(true);
    try {
      await goalAPI.deleteCourse(course.course_code);
      await fetchGoal();
    } catch (error) {
      notify.error(getErrorMessage(error, 'Không thể bỏ chọn môn học'));
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const target = Number(form.target);
    if (!form.target || !(target > 0 && target <= 4)) {
      notify.warning('GPA mục tiêu phải lớn hơn 0 và không quá 4.0');
      return;
    }
    const total = form.total === '' ? null : Number(form.total);
    if (total !== null && !(Number.isInteger(total) && total >= 1 && total <= 300)) {
      notify.warning('Tổng tín chỉ phải là số nguyên từ 1 đến 300');
      return;
    }

    setSaving(true);
    try {
      await goalAPI.save({
        target_gpa: target,
        // Trùng mặc định thì không lưu riêng, để cập nhật theo ngành.
        total_credits: total === goal.default_total_credits ? null : total,
      });
      notify.success('Lưu mục tiêu thành công!');
      await fetchGoal({ syncForm: true });
    } catch (error) {
      notify.error(getErrorMessage(error, 'Không thể lưu mục tiêu'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Bạn có chắc muốn xóa mục tiêu GPA đã lưu?')) return;
    try {
      await goalAPI.delete();
      notify.success('Xóa mục tiêu thành công!');
      fetchGoal({ syncForm: true });
    } catch (error) {
      notify.error(getErrorMessage(error, 'Không thể xóa mục tiêu'));
    }
  };

  if (loading) {
    return <Spinner />;
  }

  if (!goal) {
    return (
      <div className="panel px-4 py-12 text-center">
        <h1 className="text-base font-semibold">Không tải được mục tiêu GPA</h1>
        <p className="mt-1 text-fg-muted">Kiểm tra kết nối mạng rồi thử lại.</p>
        <button type="button" onClick={handleRetry} className="btn-secondary mt-4">
          <RotateCcw className="h-4 w-4" />
          Thử lại
        </button>
      </div>
    );
  }

  const showShortfall = goal.status === 'unreachable' || goal.achieved === false;

  return (
    <div className="space-y-5 md:space-y-6">
      <div>
        <h1 className="page-title">Mục tiêu tốt nghiệp</h1>
        <p className="mt-1 text-fg-muted">
          Đặt GPA mong muốn và thử điểm cho từng môn còn lại.
        </p>
      </div>

      <section className="panel">
        <form onSubmit={handleSave} noValidate className="space-y-4 p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="goal-target" className="field-label">
                GPA mục tiêu
              </label>
              <input
                id="goal-target"
                type="number"
                inputMode="decimal"
                min="0.01"
                max="4"
                step="0.01"
                value={form.target}
                onChange={(e) => setForm({ ...form, target: e.target.value })}
                placeholder="Ví dụ: 3.45"
                className="input-field num"
              />
              <div role="group" aria-label="Chọn mốc xếp loại" className="mt-2 flex flex-wrap gap-2">
                {CLASSIFICATIONS.map((item) => {
                  const selected = Number(form.target) === item.min;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setForm({ ...form, target: String(item.min) })}
                      className={`btn-secondary ${selected ? 'border-accent-text bg-accent/10' : ''}`}
                    >
                      {item.label}
                      <span className="num text-fg-muted">{item.min.toFixed(1)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label htmlFor="goal-total" className="field-label">
                Tổng tín chỉ tính GPA
              </label>
              <input
                id="goal-total"
                type="number"
                inputMode="numeric"
                min="1"
                max="300"
                step="1"
                value={form.total}
                onChange={(e) => setForm({ ...form, total: e.target.value })}
                placeholder="Ví dụ: 120"
                aria-describedby="goal-total-hint"
                className="input-field num"
              />
              <p id="goal-total-hint" className="mt-2 text-xs text-fg-muted">
                {goal.default_total_credits === null
                  ? 'Không tính học phần điều kiện (*).'
                  : `Theo ngành: ${goal.default_total_credits} tín chỉ, đã trừ học phần điều kiện (*). Để trống để dùng số này.`}
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            {goal.target_gpa !== null && (
              <button type="button" onClick={handleDelete} className="btn-ghost hover:text-danger">
                <Trash2 className="h-4 w-4" />
                Xóa mục tiêu
              </button>
            )}
            <button type="submit" disabled={saving} className="btn-primary">
              Lưu mục tiêu
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-t border-line p-4">
          <Projection goal={goal} />
          <dl className="flex gap-6 sm:gap-8">
            <div>
              <dt className="text-fg-muted">GPA hiện tại</dt>
              <dd className="num mt-1 text-2xl font-semibold">{formatGpa(goal.current_gpa)}</dd>
            </div>
            <div>
              <dt className="text-fg-muted">Đã tích lũy</dt>
              <dd className="num mt-1 text-2xl font-semibold">{goal.earned_credits}</dd>
            </div>
            <div>
              <dt className="text-fg-muted">Còn lại</dt>
              <dd className="num mt-1 text-2xl font-semibold">{goal.remaining_credits ?? '—'}</dd>
            </div>
          </dl>
        </div>
        <p className="border-t border-line px-4 py-2.5 text-xs text-fg-muted">
          Trang này chỉ tính lần điểm cao nhất của mỗi môn, bỏ môn F và học phần điều kiện, nên
          GPA hiện tại có thể khác trang Bảng điểm.
        </p>
      </section>

      {showShortfall && <Shortfall goal={goal} />}

      <RemainingCourses
        goal={goal}
        disabled={saving}
        onGradeChange={handleGradeChange}
        onRemove={handleRemoveCourse}
      />
    </div>
  );
}

export default Goal;
