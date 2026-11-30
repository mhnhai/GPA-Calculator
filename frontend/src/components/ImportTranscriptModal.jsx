import { useRef, useState } from 'react';
import { FileUp } from 'lucide-react';
import { transcriptAPI } from '../api/axios';
import { getErrorMessage } from '../utils/errors';
import notify from '../utils/notify';
import GradeBadge from './GradeBadge';
import Modal from './Modal';
import Spinner from './Spinner';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const courseKey = (semester, course) =>
  `${semester.year}-${semester.semester_number}-${course.course_code}`;

const allKeys = (preview) =>
  preview.semesters.flatMap((semester) =>
    semester.courses.map((course) => courseKey(semester, course)),
  );

/** Số tín chỉ của học kỳ sau khi nhập các môn đã chọn (gộp với môn đang có). */
const getResultingCredits = (semester, existing, selected) => {
  const credits = new Map(
    (existing?.courses || []).map((course) => [course.course_code, course.credits]),
  );
  semester.courses
    .filter((course) => selected.has(courseKey(semester, course)))
    .forEach((course) => credits.set(course.course_code, course.credits));
  return [...credits.values()].reduce((sum, value) => sum + value, 0);
};

function CourseStatus({ course }) {
  if (course.status === 'new') return <span className="text-success">Mới</span>;
  if (course.status === 'update') {
    return (
      <span className="text-accent-text">
        Cập nhật (điểm cũ <span className="num">{course.old_score}</span>)
      </span>
    );
  }
  return <span>Không đổi</span>;
}

function SemesterPreview({ semester, credits, selected, onToggle }) {
  const keys = semester.courses.map((course) => courseKey(semester, course));
  const checkedCount = keys.filter((key) => selected.has(key)).length;
  const overLimit = credits > semester.max_credits;

  return (
    <section className="panel overflow-hidden">
      <label className="flex cursor-pointer items-start gap-3 border-b border-line bg-subtle px-3 py-2.5">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
          checked={checkedCount === keys.length}
          ref={(node) => {
            if (node) node.indeterminate = checkedCount > 0 && checkedCount < keys.length;
          }}
          onChange={() => onToggle(keys, checkedCount !== keys.length)}
        />
        <span className="min-w-0 flex-1">
          <span className="section-title block">{semester.name}</span>
          <span className="block text-xs text-fg-muted">
            {semester.existing_semester_id ? 'Gộp vào học kỳ đã có' : 'Học kỳ mới'}
          </span>
        </span>
        <span className={`shrink-0 text-right text-xs ${overLimit ? 'text-warning' : 'text-fg-muted'}`}>
          <span className="num font-semibold">
            {credits}/{semester.max_credits}
          </span>{' '}
          tín chỉ
          {overLimit && <span className="block">Vượt tối đa</span>}
        </span>
      </label>

      <ul className="divide-y divide-line">
        {semester.courses.map((course) => {
          const key = courseKey(semester, course);
          return (
            <li key={key}>
              <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-subtle">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
                  checked={selected.has(key)}
                  onChange={() => onToggle([key], !selected.has(key))}
                />
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-medium">{course.course_name}</span>
                  <span className="block text-xs text-fg-muted">
                    <span className="num">{course.course_code}</span> ·{' '}
                    <span className="num">{course.credits}</span> tín chỉ ·{' '}
                    <CourseStatus course={course} />
                  </span>
                  {course.warnings.map((warning) => (
                    <span key={warning} className="mt-0.5 block text-xs text-warning">
                      {warning}
                    </span>
                  ))}
                </span>
                <span className="num shrink-0 pt-0.5 font-semibold">{course.score.toFixed(1)}</span>
                <GradeBadge letter={course.letter_grade} />
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Hai bước: chọn file bảng điểm PDF, xem trước rồi xác nhận nhập. */
function ImportTranscriptModal({ open, onClose, semesters, onImported }) {
  const [preview, setPreview] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  // Bỏ qua phản hồi của lần đọc file đã bị đóng hộp thoại.
  const requestRef = useRef(0);

  const reset = () => {
    requestRef.current += 1;
    setPreview(null);
    setSelected(new Set());
    setReading(false);
  };

  const handleClose = () => {
    if (saving) return;
    reset();
    onClose();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) {
      notify.warning('File lớn quá 5 MB');
      return;
    }

    requestRef.current += 1;
    const request = requestRef.current;
    setReading(true);
    try {
      const { data } = await transcriptAPI.preview(file);
      if (request !== requestRef.current) return;
      setPreview(data);
      setSelected(new Set(allKeys(data)));
    } catch (error) {
      if (request !== requestRef.current) return;
      notify.error(getErrorMessage(error, 'Không đọc được bảng điểm'));
    } finally {
      if (request === requestRef.current) setReading(false);
    }
  };

  const handleToggle = (keys, checked) => {
    setSelected((previous) => {
      const next = new Set(previous);
      keys.forEach((key) => (checked ? next.add(key) : next.delete(key)));
      return next;
    });
  };

  const rows = (preview?.semesters || []).map((semester) => {
    const existing = semesters.find((item) => item.id === semester.existing_semester_id);
    return { semester, credits: getResultingCredits(semester, existing, selected) };
  });

  const handleImport = async () => {
    const payload = rows
      .map(({ semester }) => ({
        year: semester.year,
        semester_number: semester.semester_number,
        courses: semester.courses
          .filter((course) => selected.has(courseKey(semester, course)))
          .map(({ course_code, course_name, credits, score }) => ({
            course_code,
            course_name,
            credits,
            score,
          })),
      }))
      .filter((semester) => semester.courses.length > 0);

    const overLimit = rows.filter(
      ({ semester, credits }) => credits > semester.max_credits,
    );

    setSaving(true);
    try {
      const { data } = await transcriptAPI.import({ semesters: payload });
      if (data.semesters_created + data.courses_added + data.courses_updated === 0) {
        notify.info('Bảng điểm không có gì thay đổi so với dữ liệu hiện có');
      } else {
        notify.success(
          `Đã nhập bảng điểm: ${data.semesters_created} học kỳ mới, ` +
            `thêm ${data.courses_added} môn, cập nhật ${data.courses_updated} môn`,
        );
      }
      if (overLimit.length > 0) {
        notify.warning(
          `Vượt số tín chỉ tối đa: ${overLimit.map(({ semester }) => semester.name).join(', ')}`,
        );
      }
      reset();
      onClose();
      onImported();
    } catch (error) {
      notify.error(getErrorMessage(error, 'Không thể nhập bảng điểm'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Nhập bảng điểm"
      size="lg"
      footer={
        preview && (
          <>
            <button type="button" onClick={reset} disabled={saving} className="btn-secondary">
              Chọn file khác
            </button>
            <button
              type="button"
              onClick={handleImport}
              disabled={saving || selected.size === 0}
              className="btn-primary"
            >
              {saving ? 'Đang nhập…' : `Nhập ${selected.size} môn`}
            </button>
          </>
        )
      }
    >
      {reading ? (
        <div role="status">
          <Spinner />
          <p className="text-center text-fg-muted">Đang đọc bảng điểm…</p>
        </div>
      ) : !preview ? (
        <div className="space-y-4">
          <ol className="list-decimal space-y-1 pl-5 text-fg-muted">
            <li>Mở trang bảng điểm trên hệ thống của Trường Đại học Cần Thơ.</li>
            <li>
              Nhấn Ctrl+P, chọn <span className="font-medium text-fg">Lưu dưới dạng PDF</span>{' '}
              (không chọn Microsoft Print to PDF).
            </li>
            <li>Chọn file vừa lưu để xem trước. Chưa có gì được lưu ở bước này.</li>
          </ol>
          <div>
            <label htmlFor="transcript-file" className="field-label">
              File bảng điểm (PDF, tối đa 5 MB)
            </label>
            <input
              id="transcript-file"
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="block w-full rounded-md border border-dashed border-control p-3 text-fg-muted file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-solid file:border-line-strong file:bg-surface file:px-3 file:py-1.5 file:font-medium file:text-fg"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <p className="flex items-center gap-2 font-medium">
              <FileUp className="h-4 w-4 shrink-0 text-fg-muted" aria-hidden="true" />
              {preview.student.full_name || 'Không rõ họ tên'}
              {preview.student.student_code && (
                <span className="num font-normal text-fg-muted">
                  {preview.student.student_code}
                </span>
              )}
            </p>
            <p className="mt-0.5 text-fg-muted">
              {[preview.student.major, preview.student.specialization].filter(Boolean).join(' · ')}
            </p>
          </div>

          {preview.warnings.length > 0 && (
            <ul className="space-y-1 rounded-md border border-warning/30 bg-warning/10 px-3 py-2.5 text-warning">
              {preview.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}

          {rows.length === 0 && (
            <p className="py-6 text-center text-fg-muted">
              File không có môn nào để nhập. Xem danh sách môn bị bỏ qua bên dưới.
            </p>
          )}

          {rows.map(({ semester, credits }) => (
            <SemesterPreview
              key={`${semester.year}-${semester.semester_number}`}
              semester={semester}
              credits={credits}
              selected={selected}
              onToggle={handleToggle}
            />
          ))}

          {preview.skipped.length > 0 && (
            <details className="panel px-3 py-2.5">
              <summary className="cursor-pointer font-medium">
                Bỏ qua <span className="num">{preview.skipped.length}</span> dòng
              </summary>
              <ul className="mt-2 space-y-1.5 text-xs text-fg-muted">
                {preview.skipped.map((course) => (
                  <li key={`${course.year}-${course.semester_number}-${course.course_code}`}>
                    <span className="num">
                      HK{course.semester_number} {course.year}-{course.year + 1} ·{' '}
                      {course.course_code}
                    </span>{' '}
                    {course.course_name}: {course.reason}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </Modal>
  );
}

export default ImportTranscriptModal;
