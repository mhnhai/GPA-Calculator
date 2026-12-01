import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import notify from '../utils/notify';
import { gpaAPI, semesterAPI, goalAPI } from '../api/axios';
import { Plus, Trash2, Edit3, RotateCcw, FileUp } from 'lucide-react';
import AnimatedGPA from '../components/AnimatedGPA';
import ImportTranscriptModal from '../components/ImportTranscriptModal';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';
import { GRADE_STYLES, getClassification } from '../utils/grades';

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
          <select
            id="semester-year"
            value={value.year}
            onChange={(e) => onChange({ ...value, year: parseInt(e.target.value) })}
            className="input-field"
          >
            {generateYearOptions().map(year => (
              <option key={year} value={year}>
                {year} - {year + 1}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="semester-number" className="field-label">
            Học kỳ
          </label>
          <select
            id="semester-number"
            value={value.semester_number}
            onChange={(e) => onChange({ ...value, semester_number: parseInt(e.target.value) })}
            className="input-field"
          >
            <option value={1}>Học kỳ 1</option>
            <option value={2}>Học kỳ 2</option>
            <option value={3}>Học kỳ 3</option>
          </select>
        </div>
      </div>

      <p className="rounded-md bg-subtle px-3 py-2.5 text-fg-muted">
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
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold ${GRADE_STYLES[classification.grade]}`}
    >
      {classification.label}
    </span>
  );
}

const GOAL_STATUS = {
  reachable: { label: 'Còn đạt được', className: 'text-success' },
  unreachable: { label: 'Chưa thể đạt', className: 'text-warning' },
  missing_total: { label: 'Cần nhập tổng tín chỉ', className: 'text-warning' },
};

/** Mục tiêu GPA tốt nghiệp, dẫn sang trang Mục tiêu. */
function GoalLine({ goal }) {
  if (!goal) return null;
  if (goal.target_gpa === null) {
    return (
      <p className="mt-2">
        <Link to="/goal" className="link rounded">
          Đặt mục tiêu GPA tốt nghiệp
        </Link>
      </p>
    );
  }
  const status =
    goal.status === 'completed'
      ? {
          label: goal.achieved ? 'Đã đạt' : 'Chưa đạt',
          className: goal.achieved ? 'text-success' : 'text-warning',
        }
      : GOAL_STATUS[goal.status];

  return (
    <p className="mt-2">
      <Link to="/goal" className="link rounded">
        Mục tiêu <span className="num">{goal.target_gpa.toFixed(2)}</span>
      </Link>
      {status && <span className={`ml-2 ${status.className}`}>· {status.label}</span>}
    </p>
  );
}

function Dashboard() {
  const navigate = useNavigate();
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
    if (!window.confirm(`Bạn có chắc muốn xóa "${name}"? Tất cả môn học trong học kỳ này cũng sẽ bị xóa.`)) {
      return;
    }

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
      <div className="panel px-4 py-12 text-center">
        <h1 className="text-base font-semibold">Không tải được bảng điểm</h1>
        <p className="mt-1 text-fg-muted">Kiểm tra kết nối mạng rồi thử lại.</p>
        <button type="button" onClick={handleRetry} className="btn-secondary mt-4">
          <RotateCcw className="h-4 w-4" />
          Thử lại
        </button>
      </div>
    );
  }

  const semesters = summary.semesters || [];
  const totalCredits = summary.total_credits || 0;
  const cumulativeGpa = summary.cumulative_gpa || 0;

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Tổng quan */}
      <section
        aria-label="Tổng quan"
        className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4"
      >
        <div>
          <h1 className="font-medium text-fg-muted">GPA tích lũy</h1>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="whitespace-nowrap">
              {totalCredits > 0 ? (
                <AnimatedGPA
                  value={cumulativeGpa}
                  className="text-6xl font-semibold leading-none tracking-tight"
                />
              ) : (
                <span className="num text-6xl font-semibold leading-none text-fg-muted">—</span>
              )}
              <span className="num ml-2 text-lg text-fg-muted">/ 4.00</span>
            </span>
            {totalCredits > 0 && <ClassificationBadge gpa={cumulativeGpa} />}
          </p>
          <GoalLine goal={goal} />
        </div>
        <dl className="flex gap-8">
          <div>
            <dt className="text-fg-muted">Tín chỉ tích lũy</dt>
            <dd className="num mt-1 text-2xl font-semibold">{totalCredits}</dd>
          </div>
          <div>
            <dt className="text-fg-muted">Số học kỳ</dt>
            <dd className="num mt-1 text-2xl font-semibold">{semesters.length}</dd>
          </div>
        </dl>
      </section>

      {/* Danh sách học kỳ */}
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <h2 className="section-title mr-auto">
            Học kỳ
            {semesters.length > 0 && filteredSemesters.length !== semesters.length && (
              <span className="num ml-2 font-normal text-fg-muted">
                {filteredSemesters.length}/{semesters.length}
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
            <select
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
              aria-label="Lọc theo năm học"
              className="input-field order-last w-full sm:order-none sm:w-44"
            >
              <option value="all">Tất cả năm học</option>
              {getAvailableYears().map(year => (
                <option key={year} value={year}>
                  {year} - {year + 1}
                </option>
              ))}
            </select>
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
          <div className="px-4 py-12 text-center">
            <h3 className="text-base font-semibold">Chưa có học kỳ nào</h3>
            <p className="mt-1 text-fg-muted">
              Nhập bảng điểm PDF hoặc thêm học kỳ đầu tiên để xem GPA.
            </p>
          </div>
        ) : filteredSemesters.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <h3 className="text-base font-semibold">Không tìm thấy học kỳ</h3>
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
                  <th scope="col" className="table-head text-left">Học kỳ</th>
                  <th scope="col" className="table-head hidden text-right sm:table-cell">Số môn</th>
                  <th scope="col" className="table-head hidden text-right sm:table-cell">Tín chỉ</th>
                  <th scope="col" className="table-head text-right">GPA</th>
                  <th scope="col" className="table-head w-px">
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <AnimatePresence initial={false}>
                  {filteredSemesters.map((semester) => (
                    <motion.tr
                      key={semester.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      onClick={() => navigate(`/semester/${semester.id}`)}
                      className="cursor-pointer transition-colors hover:bg-subtle"
                    >
                      <td className="table-cell py-3">
                        <Link
                          to={`/semester/${semester.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="rounded font-medium underline-offset-4 hover:underline"
                        >
                          {semester.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-fg-muted sm:hidden">
                          {semester.courses.length} môn · {semester.total_credits}/{semester.max_credits} tín chỉ
                        </p>
                      </td>
                      <td className="table-cell num hidden text-right sm:table-cell">
                        {semester.courses.length}
                      </td>
                      <td className="table-cell num hidden text-right sm:table-cell">
                        <span className={semester.total_credits > semester.max_credits ? 'text-warning' : ''}>
                          {semester.total_credits}/{semester.max_credits}
                        </span>
                      </td>
                      <td className="table-cell num text-right text-base font-semibold">
                        {semester.total_credits > 0 ? semester.semester_gpa.toFixed(2) : '—'}
                      </td>
                      <td className="table-cell cursor-default pl-0 pr-2" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSemester(semester);
                              setShowEditModal(true);
                            }}
                            className="btn-icon"
                            title="Sửa"
                            aria-label={`Sửa ${semester.name}`}
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSemester(semester.id, semester.name)}
                            className="btn-icon hover:text-danger"
                            title="Xóa"
                            aria-label={`Xóa ${semester.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </section>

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
