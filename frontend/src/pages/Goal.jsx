import { useState, useEffect, useRef } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, Trash2, X } from 'lucide-react';
import { goalAPI } from '../api/axios';
import notify from '../utils/notify';
import confirmAction from '../utils/confirm';
import { getErrorMessage } from '../utils/errors';
import { CLASSIFICATIONS } from '../utils/grades';
import { Board, BoardStat, PageBody } from '../components/Board';
import Combobox from '../components/Combobox';
import GradeBadge from '../components/GradeBadge';
import GradeInput from '../components/GradeInput';
import RollingNumber from '../components/RollingNumber';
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
    <section className="border-l-4 border-warning bg-warning/10 p-4">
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
          <div className="mt-3 border-t border-fg bg-surface px-3">
            <CourseList courses={improvements} />
          </div>
        </>
      )}
    </section>
  );
}

/** Một môn còn lại: chọn điểm dự kiến, môn tự chọn có thể bỏ. */
function CourseRow({ course, gradeOptions, disabled, onGradeChange, onRemove }) {
  const point = gradeOptions.find((option) => option.letter === course.letter_grade)?.point;

  return (
    <li className="flex items-center gap-3 px-2 py-2">
      <div className="min-w-0 flex-1">
        <p>{course.course_name}</p>
        <p className="mt-0.5 text-xs text-fg-muted">
          <span className="num">
            {course.course_code} · {course.credits} TC
          </span>
          {course.retake && <span className="ml-2 text-warning">Học lại</span>}
        </p>
      </div>
      <span className="figure hidden w-10 text-right text-xl sm:block">
        {point === undefined ? '—' : point.toFixed(1)}
      </span>
      <GradeInput
        value={course.letter_grade}
        options={gradeOptions}
        onCommit={(letter) => onGradeChange(course, letter)}
        ariaLabel={`Điểm dự kiến của ${course.course_name}`}
        className="w-20 shrink-0"
      />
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
    <div className="border-t-2 border-fg">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 bg-subtle px-2 py-2">
        <h3 className="font-bold">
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
          <div className="w-full sm:w-72">
            <Combobox
              id={`elective-${group.name}`}
              ariaLabel={`Thêm môn tự chọn vào nhóm ${group.name}`}
              options={options}
              value=""
              disabled={disabled}
              onSelect={(course) => onGradeChange(course, defaultGrade)}
              getKey={(course) => course.course_code}
              getLabel={(course) => course.course_name}
              getDescription={(course) => `${course.course_code} · ${course.credits} tín chỉ`}
              getSearchText={(course) => `${course.course_code} ${course.course_name}`}
              placeholder="Thêm môn tự chọn…"
              emptyMessage="Không tìm thấy môn phù hợp"
              floating
            />
          </div>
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
    <section data-grade-scope>
      {/* Bám dưới thanh trên để thấy GPA đổi khi đang chọn điểm ở cuối danh sách. */}
      <div className="sheet sticky top-14 z-30 flex items-end justify-between gap-3 border-b border-b-fg bg-canvas py-3">
        <div>
          <h2 className="section-title">Môn học còn lại</h2>
          <p className="mt-0.5 text-xs text-fg-muted">
            Đổi điểm dự kiến của từng môn để xem GPA tốt nghiệp thay đổi.
          </p>
        </div>
        {goal.projected_gpa !== null && (
          <p className="shrink-0 pb-4 text-right">
            <span className="mr-2 text-xs text-fg-muted">Dự kiến</span>
            <RollingNumber value={goal.projected_gpa} className="text-4xl" />
          </p>
        )}
      </div>
      {courses.length === 0 && groups.length === 0 ? (
        <p className="py-10 text-center text-fg-muted">
          {goal.default_total_credits === null
            ? 'Tài khoản chưa gắn ngành nên chưa có danh sách môn trong chương trình đào tạo.'
            : 'Bạn đã học hết các môn trong chương trình đào tạo.'}
        </p>
      ) : (
        <>
          {courses.length > 0 && (
            <ul className="divide-y divide-line">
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

/** Kết quả chính trên dải navy: GPA tốt nghiệp dự kiến theo điểm đang chọn. */
function Projection({ goal }) {
  const { projected_gpa: projected, projected_achieved: achieved } = goal;
  const unlisted = (goal.remaining_credits ?? 0) - goal.planned_credits;
  const Icon = achieved ? CheckCircle2 : AlertTriangle;

  return (
    <div>
      <p className="text-base font-semibold text-board-muted">GPA tốt nghiệp dự kiến</p>
      <p className="mt-2">
        {projected === null ? (
          <span className="figure text-8xl text-board-muted">—</span>
        ) : (
          <RollingNumber value={projected} className="text-8xl" />
        )}
        <span className="figure ml-2 text-3xl text-board-muted">/ 4.00</span>
      </p>
      {achieved !== null && (
        <p className="mt-7 flex items-center gap-2 text-base font-bold">
          <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
          {achieved ? 'Đạt' : 'Chưa đạt'} mục tiêu {formatGpa(goal.target_gpa)}
        </p>
      )}
      {goal.status === 'no_target' && (
        <p className="mt-7 text-board-muted">Lưu mục tiêu để so sánh.</p>
      )}
      {goal.status === 'missing_total' && (
        <p className="mt-7 font-bold">Nhập tổng tín chỉ tính GPA rồi lưu.</p>
      )}
      {unlisted > 0 && (
        <p className="mt-1 text-xs text-board-muted">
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
  // Theo dõi các lượt lưu điểm chồng nhau khi gõ nhanh.
  const gradeSaves = useRef({ latest: 0, pending: 0, overlapped: false });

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
    const saves = gradeSaves.current;
    const request = ++saves.latest;
    if (saves.pending > 0) saves.overlapped = true;
    saves.pending += 1;
    try {
      const response = await goalAPI.saveCourse(course.course_code, letter);
      if (request === saves.latest) setGoal(response.data);
    } catch (error) {
      notify.error(getErrorMessage(error, 'Không thể lưu điểm dự kiến'));
    } finally {
      saves.pending -= 1;
      // Các lượt chồng nhau có thể trả kết quả thiếu: tải lại một lần khi đã lưu xong.
      if (saves.pending === 0 && saves.overlapped) {
        saves.overlapped = false;
        await fetchGoal();
      }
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
    const confirmed = await confirmAction({
      title: 'Xóa mục tiêu',
      message: 'Bạn có chắc muốn xóa mục tiêu GPA đã lưu?',
      confirmLabel: 'Xóa mục tiêu',
    });
    if (!confirmed) return;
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
      <PageBody>
        <div className="sheet py-12 text-center">
          <h1 className="text-base font-bold">Không tải được mục tiêu GPA</h1>
          <p className="mt-1 text-fg-muted">Kiểm tra kết nối mạng rồi thử lại.</p>
          <button type="button" onClick={handleRetry} className="btn-secondary mt-4">
            <RotateCcw className="h-4 w-4" />
            Thử lại
          </button>
        </div>
      </PageBody>
    );
  }

  const showShortfall = goal.status === 'unreachable' || goal.achieved === false;

  return (
    <div>
      <Board>
        <h1 className="page-title">Mục tiêu tốt nghiệp</h1>
        <p className="mt-1 text-board-muted">
          Đặt GPA mong muốn và thử điểm cho từng môn còn lại.
        </p>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <Projection goal={goal} />
          <dl className="flex gap-8 sm:gap-10">
            <BoardStat label="GPA hiện tại">{formatGpa(goal.current_gpa)}</BoardStat>
            <BoardStat label="Đã tích lũy">{goal.earned_credits}</BoardStat>
            <BoardStat label="Còn lại">{goal.remaining_credits ?? '—'}</BoardStat>
          </dl>
        </div>
        <p className="mt-6 text-xs text-board-muted">
          Trang này chỉ tính lần điểm cao nhất của mỗi môn, bỏ môn F và học phần điều kiện, nên
          GPA hiện tại có thể khác trang Bảng điểm.
        </p>
      </Board>

      <PageBody className="space-y-8">
        <section className="sheet">
        <form onSubmit={handleSave} noValidate className="space-y-4 py-4">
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
                      className={`btn-secondary ${selected ? '!bg-board !text-board-fg' : ''}`}
                    >
                      {item.label}
                      <span className="num opacity-70">{item.min.toFixed(1)}</span>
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

        </section>

        {showShortfall && <Shortfall goal={goal} />}

        <RemainingCourses
          goal={goal}
          disabled={saving}
          onGradeChange={handleGradeChange}
          onRemove={handleRemoveCourse}
        />
      </PageBody>
    </div>
  );
}

export default Goal;
