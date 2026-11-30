import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import notify from '../utils/notify';
import { semesterAPI, courseAPI, catalogAPI, curriculumAPI, gpaAPI } from '../api/axios';
import { ArrowLeft, Plus, Edit3, Trash2, Search, Library, RotateCcw } from 'lucide-react';
import AnimatedGPA from '../components/AnimatedGPA';
import Combobox from '../components/Combobox';
import GradeBadge from '../components/GradeBadge';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';
import { matchesSearch } from '../utils/search';

// Grade options with corresponding score
const GRADE_OPTIONS = [
  { letter: 'A', score: 9.5, point: 4.0, label: 'A (9.0-10.0)' },
  { letter: 'B+', score: 8.5, point: 3.5, label: 'B+ (8.0-8.9)' },
  { letter: 'B', score: 7.5, point: 3.0, label: 'B (7.0-7.9)' },
  { letter: 'C+', score: 6.75, point: 2.5, label: 'C+ (6.5-6.9)' },
  { letter: 'C', score: 6.0, point: 2.0, label: 'C (5.5-6.4)' },
  { letter: 'D+', score: 5.25, point: 1.5, label: 'D+ (5.0-5.4)' },
  { letter: 'D', score: 4.5, point: 1.0, label: 'D (4.0-4.9)' },
  { letter: 'F', score: 2.0, point: 0.0, label: 'F (< 4.0)' },
];

const getScoreFromLetter = (letter) => {
  const grade = GRADE_OPTIONS.find(g => g.letter === letter);
  return grade ? grade.score : 0;
};

const getLetterFromScore = (score) => {
  if (score >= 9.0) return 'A';
  if (score >= 8.0) return 'B+';
  if (score >= 7.0) return 'B';
  if (score >= 6.5) return 'C+';
  if (score >= 5.5) return 'C';
  if (score >= 5.0) return 'D+';
  if (score >= 4.0) return 'D';
  return 'F';
};

const courseSearchText = (course) => `${course.course_code} ${course.course_name}`;

function CurriculumError({ onRetry }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-danger">Không tải được danh sách môn của ngành.</p>
      <button type="button" onClick={onRetry} className="btn-secondary">
        <RotateCcw className="h-4 w-4" />
        Thử lại
      </button>
    </div>
  );
}

function CourseFields({ value, onChange, curriculum, takenCodes }) {
  // Chọn ở ô mã hay ô tên đều điền đủ mã, tên và số tín chỉ.
  const handleSelectCourse = (course) =>
    onChange({
      ...value,
      course_code: course.course_code,
      course_name: course.course_name,
      credits: course.credits,
    });

  const comboboxProps = {
    options: curriculum.courses,
    loading: curriculum.loading,
    onSelect: handleSelectCourse,
    getKey: (course) => course.id,
    getSearchText: courseSearchText,
    isDisabled: (course) => takenCodes.has(course.course_code),
    disabledHint: 'Đã thêm',
    emptyMessage: 'Không có môn phù hợp trong chương trình đào tạo',
  };

  return (
    <>
      <div>
        <label htmlFor="course-code" className="field-label">
          Mã học phần
        </label>
        <Combobox
          {...comboboxProps}
          id="course-code"
          value={value.course_code}
          getLabel={(course) => course.course_code}
          getDescription={(course) => course.course_name}
          inputClassName="num"
          placeholder="Chọn mã học phần"
        />
      </div>

      <div>
        <label htmlFor="course-name" className="field-label">
          Tên học phần
        </label>
        <Combobox
          {...comboboxProps}
          id="course-name"
          value={value.course_name}
          getLabel={(course) => course.course_name}
          getDescription={(course) => `${course.course_code} · ${course.credits} tín chỉ`}
          placeholder="Chọn tên học phần"
        />
      </div>

      {curriculum.error && <CurriculumError onRetry={curriculum.retry} />}

      <div className="grid grid-cols-[1fr_2fr] gap-3">
        <div>
          <label htmlFor="course-credits" className="field-label">
            Số tín chỉ
          </label>
          <input
            id="course-credits"
            type="number"
            value={value.credits}
            onChange={(e) => onChange({ ...value, credits: e.target.value })}
            className="input-field num"
            min="1"
            max="10"
          />
        </div>
        <div>
          <label htmlFor="course-grade" className="field-label">
            Điểm chữ
          </label>
          <select
            id="course-grade"
            value={value.letter_grade}
            onChange={(e) => onChange({ ...value, letter_grade: e.target.value })}
            className="input-field"
          >
            {GRADE_OPTIONS.map(grade => (
              <option key={grade.letter} value={grade.letter}>
                {grade.label} → {grade.point.toFixed(1)}
              </option>
            ))}
          </select>
        </div>
      </div>
    </>
  );
}

function SemesterDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [semester, setSemester] = useState(null);
  const [gpaSummary, setGpaSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [newCourse, setNewCourse] = useState({
    course_code: '',
    course_name: '',
    credits: '3',
    letter_grade: 'A',
  });

  // Môn học chung + môn ngành của user
  const [curriculumCourses, setCurriculumCourses] = useState([]);
  const [curriculumMajor, setCurriculumMajor] = useState(null);
  const [curriculumLoading, setCurriculumLoading] = useState(true);
  const [curriculumError, setCurriculumError] = useState(false);

  // Catalog states
  const [catalogSearch, setCatalogSearch] = useState('');
  const [selectedCourses, setSelectedCourses] = useState([]);

  useEffect(() => {
    fetchSemester();
    fetchGpaSummary();
  }, [id]);

  useEffect(() => {
    fetchCurriculum();
  }, []);

  const fetchSemester = async () => {
    try {
      const response = await semesterAPI.getOne(id);
      setSemester(response.data);
    } catch (error) {
      notify.error('Không thể tải dữ liệu học kỳ');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const fetchGpaSummary = async () => {
    try {
      const response = await gpaAPI.getSummary();
      setGpaSummary(response.data);
    } catch (error) {
      console.error('Không thể tải GPA tích lũy');
    }
  };

  const fetchCurriculum = async () => {
    setCurriculumLoading(true);
    setCurriculumError(false);
    try {
      const response = await curriculumAPI.getMine();
      setCurriculumCourses(
        response.data.all_courses
          .filter((course) => course.is_active)
          .sort((a, b) => a.course_code.localeCompare(b.course_code)),
      );
      setCurriculumMajor(response.data.major);
    } catch (error) {
      setCurriculumError(true);
      notify.error('Không thể tải kho môn học');
    } finally {
      setCurriculumLoading(false);
    }
  };

  const catalogCourses = curriculumCourses.filter((course) =>
    matchesSearch(courseSearchText(course), catalogSearch),
  );

  const toggleCourseSelection = (courseId) => {
    setSelectedCourses(prev =>
      prev.includes(courseId)
        ? prev.filter(id => id !== courseId)
        : [...prev, courseId]
    );
  };

  const selectAllFiltered = () => {
    const existingCodes = new Set(semester?.courses?.map(c => c.course_code) || []);
    const availableCourses = catalogCourses.filter(c => !existingCodes.has(c.course_code));
    setSelectedCourses(availableCourses.map(c => c.id));
  };

  const deselectAll = () => {
    setSelectedCourses([]);
  };

  const closeCatalog = () => {
    setShowCatalogModal(false);
    setSelectedCourses([]);
    setCatalogSearch('');
  };

  const handleBulkAdd = async () => {
    if (selectedCourses.length === 0) {
      notify.warning('Vui lòng chọn ít nhất một môn học');
      return;
    }

    try {
      await catalogAPI.bulkAdd({
        semester_id: parseInt(id),
        course_ids: selectedCourses,
        default_score: 0
      });
      notify.success(`Đã thêm ${selectedCourses.length} môn học!`);
      closeCatalog();
      fetchSemester();
      fetchGpaSummary();
    } catch (error) {
      notify.error('Không thể thêm môn học');
    }
  };

  const handleAddCourse = async (e) => {
    e.preventDefault();
    if (!newCourse.course_code || !newCourse.course_name) {
      notify.warning('Vui lòng chọn môn học');
      return;
    }

    const score = getScoreFromLetter(newCourse.letter_grade);
    const credits = parseInt(newCourse.credits) || 1;

    try {
      await courseAPI.create({
        course_code: newCourse.course_code,
        course_name: newCourse.course_name,
        credits: credits,
        score: score,
        semester_id: parseInt(id)
      });
      notify.success('Thêm môn học thành công!');
      setShowAddModal(false);
      setNewCourse({ course_code: '', course_name: '', credits: '3', letter_grade: 'A' });
      fetchSemester();
      fetchGpaSummary();
    } catch (error) {
      notify.error('Không thể thêm môn học');
    }
  };

  const handleEditCourse = async (e) => {
    e.preventDefault();

    const score = getScoreFromLetter(editingCourse.letter_grade);
    const credits = parseInt(editingCourse.credits) || 1;

    try {
      await courseAPI.update(editingCourse.id, {
        course_code: editingCourse.course_code,
        course_name: editingCourse.course_name,
        credits: credits,
        score: score,
      });
      notify.success('Cập nhật môn học thành công!');
      setShowEditModal(false);
      setEditingCourse(null);
      fetchSemester();
      fetchGpaSummary();
    } catch (error) {
      notify.error('Không thể cập nhật môn học');
    }
  };

  const handleDeleteCourse = async (courseId, courseName) => {
    if (!window.confirm(`Bạn có chắc muốn xóa môn "${courseName}"?`)) {
      return;
    }

    try {
      await courseAPI.delete(courseId);
      notify.success('Xóa môn học thành công!');
      fetchSemester();
      fetchGpaSummary();
    } catch (error) {
      notify.error('Không thể xóa môn học');
    }
  };

  if (loading) {
    return <Spinner />;
  }

  const courses = semester?.courses || [];
  const curriculum = {
    courses: curriculumCourses,
    loading: curriculumLoading,
    error: curriculumError,
    retry: fetchCurriculum,
  };
  // Mã môn đã có trong học kỳ, trừ môn đang sửa.
  const getTakenCodes = (editingId) =>
    new Set(courses.filter((c) => c.id !== editingId).map((c) => c.course_code));

  const stats = [
    {
      label: 'GPA học kỳ',
      value: semester?.total_credits ? <AnimatedGPA value={semester.semester_gpa || 0} /> : '—',
    },
    {
      label: 'GPA tích lũy',
      value: gpaSummary?.total_credits ? <AnimatedGPA value={gpaSummary.cumulative_gpa || 0} /> : '—',
    },
    {
      label: 'Tín chỉ học kỳ',
      value: (
        <span className={semester?.total_credits > semester?.max_credits ? 'text-warning' : ''}>
          {semester?.total_credits || 0}/{semester?.max_credits}
        </span>
      ),
    },
    { label: 'Số môn học', value: courses.length },
  ];

  return (
    <div className="space-y-5 md:space-y-6">
      <div>
        <Link
          to="/dashboard"
          className="-ml-1 inline-flex items-center gap-1.5 rounded px-1 py-1 text-fg-muted hover:text-fg"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Bảng điểm
        </Link>
        <h1 className="page-title mt-2">{semester?.name}</h1>
      </div>

      {/* Số liệu học kỳ */}
      <dl className="panel grid grid-cols-2 gap-px overflow-hidden bg-line md:grid-cols-4">
        {stats.map((stat, index) => (
          <div key={stat.label} className="flex flex-col justify-between bg-surface px-4 py-3">
            <dt className="text-fg-muted">{stat.label}</dt>
            <dd
              className={`num mt-1 font-semibold leading-none tracking-tight ${index === 0 ? 'text-4xl' : 'text-2xl'}`}
            >
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      {/* Danh sách môn học */}
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <h2 className="section-title mr-auto">Môn học</h2>
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
            <button type="button" onClick={() => setShowCatalogModal(true)} className="btn-secondary">
              <Library className="h-4 w-4" />
              Chọn từ kho
            </button>
            <button type="button" onClick={() => setShowAddModal(true)} className="btn-primary">
              <Plus className="h-4 w-4" />
              Thêm môn học
            </button>
          </div>
        </div>

        {courses.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <h3 className="text-base font-semibold">Chưa có môn học nào</h3>
            <p className="mt-1 text-fg-muted">
              Thêm môn đầu tiên hoặc chọn nhiều môn từ kho để xem GPA.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th scope="col" className="table-head hidden text-left sm:table-cell">Mã học phần</th>
                  <th scope="col" className="table-head text-left">Môn học</th>
                  <th scope="col" className="table-head px-2 text-right sm:px-3">
                    <abbr title="Tín chỉ" className="no-underline">TC</abbr>
                  </th>
                  <th scope="col" className="table-head px-2 text-center sm:px-3">Điểm chữ</th>
                  <th scope="col" className="table-head hidden text-right sm:table-cell">Hệ 4</th>
                  <th scope="col" className="table-head w-px">
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <AnimatePresence initial={false}>
                  {courses.map((course) => (
                    <motion.tr
                      key={course.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="transition-colors hover:bg-subtle"
                    >
                      <td className="table-cell num hidden whitespace-nowrap text-fg-muted sm:table-cell">
                        {course.course_code}
                      </td>
                      <td className="table-cell">
                        <p className="break-words font-medium">{course.course_name}</p>
                        <p className="num mt-0.5 text-xs text-fg-muted sm:hidden">
                          {course.course_code}
                        </p>
                      </td>
                      <td className="table-cell num px-2 text-right sm:px-3">{course.credits}</td>
                      <td className="table-cell px-2 text-center sm:px-3">
                        <GradeBadge letter={course.letter_grade} />
                        <p className="num mt-0.5 text-xs text-fg-muted sm:hidden">
                          {course.grade_point.toFixed(1)}
                        </p>
                      </td>
                      <td className="table-cell num hidden text-right font-semibold sm:table-cell">
                        {course.grade_point.toFixed(1)}
                      </td>
                      <td className="table-cell pl-0 pr-2">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCourse({
                                ...course,
                                letter_grade: course.letter_grade || getLetterFromScore(course.score)
                              });
                              setShowEditModal(true);
                            }}
                            className="btn-icon"
                            title="Sửa"
                            aria-label={`Sửa môn ${course.course_name}`}
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCourse(course.id, course.course_name)}
                            className="btn-icon hover:text-danger"
                            title="Xóa"
                            aria-label={`Xóa môn ${course.course_name}`}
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

      <Modal open={showAddModal} onClose={() => setShowAddModal(false)} title="Thêm môn học">
        <form onSubmit={handleAddCourse} className="space-y-4">
          <CourseFields
            value={newCourse}
            onChange={setNewCourse}
            curriculum={curriculum}
            takenCodes={getTakenCodes()}
          />
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setShowAddModal(false)} className="btn-secondary">
              Hủy
            </button>
            <button type="submit" className="btn-primary">
              Thêm môn học
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={showEditModal && Boolean(editingCourse)}
        onClose={() => setShowEditModal(false)}
        title="Chỉnh sửa môn học"
      >
        {editingCourse && (
          <form onSubmit={handleEditCourse} className="space-y-4">
            <CourseFields
              value={editingCourse}
              onChange={setEditingCourse}
              curriculum={curriculum}
              takenCodes={getTakenCodes(editingCourse.id)}
            />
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

      <Modal
        open={showCatalogModal}
        onClose={closeCatalog}
        title="Kho môn học"
        size="lg"
        header={
          <>
            {!curriculumLoading && !curriculumError && (
              <p className="mb-3 text-fg-muted">
                {curriculumMajor ? (
                  <>
                    Môn chung và môn ngành{' '}
                    <span className="font-medium text-fg">{curriculumMajor.name}</span>
                  </>
                ) : (
                  'Bạn chưa được gán ngành, chỉ hiện môn học chung.'
                )}
              </p>
            )}
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                className="input-field pl-9"
                aria-label="Tìm môn học"
                placeholder="Tìm theo mã hoặc tên môn"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-4">
                <button type="button" onClick={selectAllFiltered} className="link rounded py-1">
                  Chọn tất cả
                </button>
                <button
                  type="button"
                  onClick={deselectAll}
                  className="rounded py-1 text-fg-muted hover:text-fg"
                >
                  Bỏ chọn tất cả
                </button>
              </div>
              <span className="text-fg-muted" aria-live="polite">
                Đã chọn <span className="num font-semibold text-fg">{selectedCourses.length}</span> môn
              </span>
            </div>
          </>
        }
        footer={
          <>
            <button type="button" onClick={closeCatalog} className="btn-secondary">
              Hủy
            </button>
            <button
              type="button"
              onClick={handleBulkAdd}
              disabled={selectedCourses.length === 0}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              Thêm {selectedCourses.length > 0 ? `${selectedCourses.length} môn` : 'môn học'}
            </button>
          </>
        }
      >
        {/* Chiều cao cố định để hộp thoại không nhảy khi tìm kiếm */}
        <div className="h-[45dvh]">
          {curriculumLoading ? (
            <Spinner className="h-full" />
          ) : curriculumError ? (
            <CurriculumError onRetry={fetchCurriculum} />
          ) : catalogCourses.length === 0 ? (
            <p className="py-12 text-center text-fg-muted">
              Không tìm thấy môn học nào. Thử mã hoặc tên khác.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {catalogCourses.map((course) => {
                const isAdded = courses.some(c => c.course_code === course.course_code);
                const isSelected = selectedCourses.includes(course.id);

                return (
                  <li key={course.id}>
                    <label
                      className={`flex items-center gap-3 rounded-md px-2 py-2.5 ${
                        isAdded
                          ? 'cursor-not-allowed text-fg-muted'
                          : isSelected
                            ? 'cursor-pointer bg-accent/10'
                            : 'cursor-pointer hover:bg-subtle'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isAdded || isSelected}
                        disabled={isAdded}
                        onChange={() => toggleCourseSelection(course.id)}
                        className="h-4 w-4 shrink-0 accent-[rgb(var(--accent))]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block break-words font-medium">{course.course_name}</span>
                        <span className="num block text-xs text-fg-muted">
                          {course.course_code}
                          {isAdded && <span className="font-sans"> · Đã thêm</span>}
                        </span>
                      </span>
                      <span className="num shrink-0 text-fg-muted">{course.credits} TC</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Modal>
    </div>
  );
}

export default SemesterDetail;
