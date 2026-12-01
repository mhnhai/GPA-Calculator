import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import notify from '../utils/notify';
import confirmAction from '../utils/confirm';
import { gpaAPI, semesterAPI, goalAPI } from '../api/axios';
import { ChevronRight, Edit3, FileUp, Keyboard, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Board, BoardStat, PageBody } from '../components/Board';
import GradeBadge from '../components/GradeBadge';
import RollingNumber from '../components/RollingNumber';
import Dropdown from '../components/Dropdown';
import ImportTranscriptModal from '../components/ImportTranscriptModal';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';
import { getClassification } from '../utils/grades';

// Helper function to generate semester name
const generateSemesterName = (year, semesterNumber) => {
  const semesterLabel = semesterNumber === 3 ? 'HK3' : `HK${semesterNumber}`;
  return `${semesterLabel} - Năm học ${year} - ${year + 1}`;
};

// Generate year options (from 2020 to current year + 5)
const generateYearOptions = () => {
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let y = 2020; y <= currentYear + 5; y++) {
    years.push(y);
  }
  return years;
};

function SemesterFields({ value, onChange }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="semester-year" className="field-label">
            Năm học
          </label>
          <Dropdown
            id="semester-year"
            value={value.year}
            options={generateYearOptions().map((year) => ({
              value: year,
              label: `${year} - ${year + 1}`,
            }))}
            onChange={(year) => onChange({ ...value, year })}
          />
        </div>
        <div>
          <label htmlFor="semester-number" className="field-label">
            Học kỳ
          </label>
          <Dropdown
            id="semester-number"
            value={value.semester_number}
            options={[1, 2, 3].map((number) => ({ value: number, label: `Học kỳ ${number}` }))}
            onChange={(number) => onChange({ ...value, semester_number: number })}
          />
        </div>
      </div>

      <p className="bg-subtle px-3 py-2.5 text-fg-muted">
        Tên học kỳ:{' '}
        <span className="font-medium text-fg">
          {generateSemesterName(value.year, value.semester_number)}
        </span>
      </p>
    </>
  );
}

function ClassificationBadge({ gpa }) {
  const classification = getClassification(gpa);
  if (!classification) return null;
  return (
    <span className="inline-flex items-center border-2 border-board-fg px-2.5 py-1 text-base font-bold">
      {classification.label}
    </span>
  );
}

const GOAL_STATUS = {
  reachable: 'Còn đạt được',
  unreachable: 'Chưa thể đạt',
  missing_total: 'Cần nhập tổng tín chỉ',
};

/** Mục tiêu GPA tốt nghiệp, dẫn sang trang Mục tiêu. */
function GoalLine({ goal }) {
  if (!goal) return null;
  const linkClass = 'font-bold underline underline-offset-4 hover:decoration-2';
  if (goal.target_gpa === null) {
    return (
      <p className="mt-7">
        <Link to="/goal" className={linkClass}>
          Đặt mục tiêu GPA tốt nghiệp
        </Link>
      </p>
    );
  }
  let status = GOAL_STATUS[goal.status];
  if (goal.status === 'completed') status = goal.achieved ? 'Đã đạt' : 'Chưa đạt';

  return (
    <p className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1">
      <Link to="/goal" className={linkClass}>
        Mục tiêu <span className="num">{goal.target_gpa.toFixed(2)}</span>
      </Link>
      {status && <span className="text-board-muted">{status}</span>}
    </p>
  );
}

const formatSemesterGpa = (semester) =>
  semester.total_credits > 0 ? semester.semester_gpa.toFixed(2) : '—';

/** Một học kỳ trong bảng điểm: dòng tiêu đề có GPA, mở ra là các môn. */
function SemesterGroup({ semester, open, onToggle, onEdit, onDelete }) {
  const courses = [...semester.courses].sort((a, b) => a.id - b.id);
  const overLimit = semester.total_credits > semester.max_credits;
  const detailPath = `/semester/${semester.id}`;

  return (
    <motion.tbody
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="border-b-2 border-fg"
    >
      <tr className="cursor-pointer hover:bg-subtle" onClick={onToggle}>
        <th scope="rowgroup" className="table-cell py-3 text-left">
          <button
            type="button"
            aria-expanded={open}
            onClick={(e) => {
              e.stopPropagation();
              onToggle();
            }}
            className="flex items-start gap-2 text-left text-base font-bold"
          >
            <ChevronRight
              className={`mt-0.5 h-5 w-5 shrink-0 transition-transform duration-150 ${open ? 'rotate-90' : ''}`}
              aria-hidden="true"
            />
            {semester.name}
          </button>
          <p className="num mt-0.5 pl-7 text-xs font-normal text-fg-muted sm:hidden">
            {courses.length} môn
          </p>
        </th>
        <td className="table-cell num hidden text-fg-muted sm:table-cell">{courses.length} môn</td>
        <td className={`table-cell num text-right font-semibold ${overLimit ? 'text-warning' : ''}`}>
          <span title={overLimit ? 'Vượt số tín chỉ tối đa' : undefined}>
            {semester.total_credits}/{semester.max_credits}
          </span>
        </td>
        <td className="table-cell text-right text-xs text-fg-muted">GPA</td>
        <td className="table-cell figure text-right text-2xl">{formatSemesterGpa(semester)}</td>
        <td className="table-cell hidden pr-0 sm:table-cell" onClick={(e) => e.stopPropagation()}>
          <div className="flex justify-end">
            <Link
              to={detailPath}
              className="btn-icon"
              title="Nhập điểm"
              aria-label={`Nhập điểm ${semester.name}`}
            >
              <Keyboard className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={onEdit}
              className="btn-icon"
              title="Sửa học kỳ"
              aria-label={`Sửa ${semester.name}`}
            >
              <Edit3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="btn-icon hover:text-danger"
              title="Xóa học kỳ"
              aria-label={`Xóa ${semester.name}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </td>
      </tr>

      {open &&
        courses.map((course) => (
          <tr key={course.id} className="border-t border-line">
            <td className="table-cell pl-9">
              {course.course_name}
              <span className="num block text-xs text-fg-muted sm:hidden">{course.course_code}</span>
            </td>
            <td className="table-cell num hidden text-fg-muted sm:table-cell">{course.course_code}</td>
            <td className="table-cell num text-right">{course.credits}</td>
            <td className="table-cell text-right">
              <GradeBadge letter={course.letter_grade} />
            </td>
            <td className="table-cell num text-right font-semibold">
              {course.grade_point.toFixed(1)}
            </td>
            <td className="hidden sm:table-cell" />
          </tr>
        ))}

      {open && (
        <tr className="border-t border-line">
          <td colSpan={6} className="py-2 pl-9">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {courses.length === 0 && <span className="text-fg-muted">Chưa có môn học nào.</span>}
              <Link to={detailPath} className="link py-1">
                Nhập điểm học kỳ này
              </Link>
              <span className="ml-auto flex gap-1 sm:hidden">
                <button type="button" onClick={onEdit} className="btn-ghost">
                  Sửa
                </button>
                <button type="button" onClick={onDelete} className="btn-ghost hover:text-danger">
                  Xóa
                </button>
              </span>
            </div>
          </td>
        </tr>
      )}
    </motion.tbody>
  );
}

function Dashboard() {
  // Học kỳ người dùng đã tự mở hoặc đóng; còn lại chỉ học kỳ mới nhất mở sẵn.
  const [openState, setOpenState] = useState({});
  const [summary, setSummary] = useState(null);
  const [goal, setGoal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingSemester, setEditingSemester] = useState(null);
  const [newSemester, setNewSemester] = useState({
    year: new Date().getFullYear(),
    semester_number: 1,
  });

  // Filter states
  const [filterYear, setFilterYear] = useState('all');
  const [filterSemester, setFilterSemester] = useState('all');

  useEffect(() => {
    fetchSummary();
    fetchGoal();
  }, []);

  // Get unique years from semesters for filter
  const getAvailableYears = () => {
    if (!summary?.semesters) return [];
    const years = [...new Set(summary.semesters.map(s => s.year))];
    return years.sort((a, b) => b - a);
  };

  // Filter semesters
  const filteredSemesters = summary?.semesters?.filter(semester => {
    const matchYear = filterYear === 'all' || semester.year === parseInt(filterYear);
    const matchSemester = filterSemester === 'all' || semester.semester_number === parseInt(filterSemester);
    return matchYear && matchSemester;
  }) || [];

  const resetFilters = () => {
    setFilterYear('all');
    setFilterSemester('all');
  };

  const fetchSummary = async () => {
    try {
      const response = await gpaAPI.getSummary();
      setSummary(response.data);
    } catch (error) {
      notify.error('Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  const fetchGoal = async () => {
    try {
      const response = await goalAPI.get();
      setGoal(response.data);
    } catch (error) {
      notify.error('Không thể tải mục tiêu GPA');
    }
  };

  const handleRetry = () => {
    setLoading(true);
    fetchSummary();
    fetchGoal();
  };

  const handleAddSemester = async (e) => {
    e.preventDefault();

    const generatedName = generateSemesterName(newSemester.year, newSemester.semester_number);

    try {
      await semesterAPI.create({
        name: generatedName,
        year: newSemester.year,
        semester_number: newSemester.semester_number,
      });
      notify.success('Thêm học kỳ thành công!');
      setShowAddModal(false);
      setNewSemester({ year: new Date().getFullYear(), semester_number: 1 });
      fetchSummary();
    } catch (error) {
      notify.error('Không thể thêm học kỳ');
    }
  };

  const handleEditSemester = async (e) => {
    e.preventDefault();

    const generatedName = generateSemesterName(editingSemester.year, editingSemester.semester_number);

    try {
      await semesterAPI.update(editingSemester.id, {
        name: generatedName,
        year: editingSemester.year,
        semester_number: editingSemester.semester_number,
      });
      notify.success('Cập nhật học kỳ thành công!');
      setShowEditModal(false);
      setEditingSemester(null);
      fetchSummary();
    } catch (error) {
      notify.error('Không thể cập nhật học kỳ');
    }
  };

  const handleDeleteSemester = async (id, name) => {
    const confirmed = await confirmAction({
      title: 'Xóa học kỳ',
      message: `Bạn có chắc muốn xóa "${name}"? Tất cả môn học trong học kỳ này cũng sẽ bị xóa.`,
      confirmLabel: 'Xóa học kỳ',
    });
    if (!confirmed) return;

    try {
      await semesterAPI.delete(id);
      notify.success('Xóa học kỳ thành công!');
      fetchSummary();
      fetchGoal();
    } catch (error) {
      notify.error('Không thể xóa học kỳ');
    }
  };

  if (loading) {
    return <Spinner />;
  }

  if (!summary) {
    return (
      <PageBody>
        <div className="sheet py-12 text-center">
          <h1 className="text-base font-bold">Không tải được bảng điểm</h1>
          <p className="mt-1 text-fg-muted">Kiểm tra kết nối mạng rồi thử lại.</p>
          <button type="button" onClick={handleRetry} className="btn-secondary mt-4">
            <RotateCcw className="h-4 w-4" />
            Thử lại
          </button>
        </div>
      </PageBody>
    );
  }

  const semesters = summary.semesters || [];
  const totalCredits = summary.total_credits || 0;
  const cumulativeGpa = summary.cumulative_gpa || 0;
  // API trả học kỳ mới nhất đứng đầu.
  const newestId = semesters[0]?.id;
  const isOpen = (semesterId) => openState[semesterId] ?? semesterId === newestId;
  const toggleSemester = (semesterId) =>
    setOpenState((current) => ({ ...current, [semesterId]: !isOpen(semesterId) }));

  return (
    <div>
      {/* Tổng quan */}
      <Board aria-label="Tổng quan">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div>
            <h1 className="text-base font-semibold text-board-muted">GPA tích lũy</h1>
            <p className="mt-2 flex flex-wrap items-end gap-x-4 gap-y-6">
              <span className="whitespace-nowrap">
                {totalCredits > 0 ? (
                  <RollingNumber value={cumulativeGpa} className="text-8xl md:text-9xl" />
                ) : (
                  <span className="figure text-8xl text-board-muted md:text-9xl">—</span>
                )}
                <span className="figure ml-2 text-3xl text-board-muted">/ 4.00</span>
              </span>
              {totalCredits > 0 && <ClassificationBadge gpa={cumulativeGpa} />}
            </p>
            <GoalLine goal={goal} />
          </div>
          <dl className="flex gap-10">
            <BoardStat label="Tín chỉ tích lũy">{totalCredits}</BoardStat>
            <BoardStat label="Số học kỳ">{semesters.length}</BoardStat>
          </dl>
        </div>
      </Board>

      {/* Bảng điểm */}
      <PageBody>
        <section>
          <div className="sheet-head">
            <h2 className="section-title mr-auto">
              Bảng điểm
              {semesters.length > 0 && filteredSemesters.length !== semesters.length && (
                <span className="num ml-2 font-normal text-fg-muted">
                  {filteredSemesters.length}/{semesters.length} học kỳ
                </span>
              )}
            </h2>
            {filterYear !== 'all' && (
              <button type="button" onClick={resetFilters} className="btn-ghost">
                <RotateCcw className="h-3.5 w-3.5" />
                Xóa lọc
              </button>
            )}
            {semesters.length > 0 && (
              <Dropdown
                value={filterYear}
                options={[
                  { value: 'all', label: 'Tất cả năm học' },
                  ...getAvailableYears().map((year) => ({
                    value: String(year),
                    label: `${year} - ${year + 1}`,
                  })),
                ]}
                onChange={setFilterYear}
                ariaLabel="Lọc theo năm học"
                className="order-last w-full sm:order-none sm:w-44"
              />
            )}
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
              <button type="button" onClick={() => setShowImportModal(true)} className="btn-secondary">
                <FileUp className="h-4 w-4 shrink-0" />
                Nhập bảng điểm
              </button>
              <button type="button" onClick={() => setShowAddModal(true)} className="btn-primary">
                <Plus className="h-4 w-4" />
                Thêm học kỳ
              </button>
            </div>
          </div>

          {semesters.length === 0 ? (
            <div className="border-t border-fg py-12 text-center">
              <h3 className="text-base font-bold">Chưa có học kỳ nào</h3>
              <p className="mt-1 text-fg-muted">
                Nhập bảng điểm PDF hoặc thêm học kỳ đầu tiên để xem GPA.
              </p>
            </div>
          ) : filteredSemesters.length === 0 ? (
            <div className="border-t border-fg py-12 text-center">
              <h3 className="text-base font-bold">Không tìm thấy học kỳ</h3>
              <p className="mt-1 text-fg-muted">Không có học kỳ nào phù hợp với bộ lọc.</p>
              <button type="button" onClick={resetFilters} className="btn-secondary mt-4">
                <RotateCcw className="h-4 w-4" />
                Xóa bộ lọc
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th scope="col" className="table-head text-left">Môn học</th>
                    <th scope="col" className="table-head hidden text-left sm:table-cell">Mã học phần</th>
                    <th scope="col" className="table-head text-right">
                      <abbr title="Tín chỉ" className="no-underline">TC</abbr>
                    </th>
                    <th scope="col" className="table-head text-right">Điểm</th>
                    <th scope="col" className="table-head text-right">Hệ 4</th>
                    <th scope="col" className="table-head hidden w-px sm:table-cell">
                      <span className="sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <AnimatePresence initial={false}>
                  {filteredSemesters.map((semester) => (
                    <SemesterGroup
                      key={semester.id}
                      semester={semester}
                      open={isOpen(semester.id)}
                      onToggle={() => toggleSemester(semester.id)}
                      onEdit={() => {
                        setEditingSemester(semester);
                        setShowEditModal(true);
                      }}
                      onDelete={() => handleDeleteSemester(semester.id, semester.name)}
                    />
                  ))}
                </AnimatePresence>
              </table>
            </div>
          )}
        </section>
      </PageBody>

      <ImportTranscriptModal
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        semesters={semesters}
        onImported={() => {
          fetchSummary();
          fetchGoal();
        }}
      />

      <Modal open={showAddModal} onClose={() => setShowAddModal(false)} title="Thêm học kỳ">
        <form onSubmit={handleAddSemester} className="space-y-4">
          <SemesterFields value={newSemester} onChange={setNewSemester} />
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setShowAddModal(false)} className="btn-secondary">
              Hủy
            </button>
            <button type="submit" className="btn-primary">
              Thêm học kỳ
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={showEditModal && Boolean(editingSemester)}
        onClose={() => setShowEditModal(false)}
        title="Chỉnh sửa học kỳ"
      >
        {editingSemester && (
          <form onSubmit={handleEditSemester} className="space-y-4">
            <SemesterFields value={editingSemester} onChange={setEditingSemester} />
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowEditModal(false)} className="btn-secondary">
                Hủy
              </button>
              <button type="submit" className="btn-primary">
                Lưu thay đổi
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export default Dashboard;
