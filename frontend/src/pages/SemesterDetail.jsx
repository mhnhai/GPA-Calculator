import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import notify from '../utils/notify';
import { semesterAPI, courseAPI, catalogAPI, curriculumAPI, gpaAPI } from '../api/axios';
import { ArrowLeft, Plus, Trash2, Search, Library, RotateCcw } from 'lucide-react';
import AnimatedGPA from '../components/AnimatedGPA';
import Combobox from '../components/Combobox';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';
import { matchesSearch } from '../utils/search';
import { getErrorMessage } from '../utils/errors';
import { GRADE_STYLES } from '../utils/grades';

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

// Điểm hệ 4 cao nhất còn được học cải thiện (D+, D) hoặc phải học lại (F).
const IMPROVABLE_MAX_POINT = 1.5;

const normalizeCode = (code) => code.replace(/\s+/g, '').toUpperCase();

/** Lần học có điểm cao nhất của mỗi mã môn. */
const getBestAttempts = (courses) => {
  const best = new Map();
  courses.forEach((course) => {
    const code = normalizeCode(course.course_code);
    if (!best.has(code) || course.grade_point > best.get(code).grade_point) {
      best.set(code, course);
    }
  });
  return best;
};

/**
 * Môn được phép chọn: chưa học ở học kỳ nào. Khi bật học cải thiện thì thêm các môn
 * điểm D+, D, F đã học ở học kỳ khác, kể cả môn không có trong chương trình đào tạo.
 */
const getAvailableCourses = ({ catalog, best, semesterCodes, showImprove }) => {
  const isImprovable = (attempt) => attempt.grade_point <= IMPROVABLE_MAX_POINT;
  const catalogCodes = new Set(catalog.map((course) => normalizeCode(course.course_code)));
  const options = [];

  if (showImprove) {
    best.forEach((attempt, code) => {
      if (!catalogCodes.has(code) && !semesterCodes.has(code) && isImprovable(attempt)) {
        options.push({
          id: `taken-${code}`,
          course_code: attempt.course_code,
          course_name: attempt.course_name,
          credits: attempt.credits,
          improveGrade: attempt.letter_grade,
        });
      }
    });
  }

  catalog.forEach((course) => {
    const code = normalizeCode(course.course_code);
    if (semesterCodes.has(code)) return;
    const attempt = best.get(code);
    if (!attempt) {
      options.push(course);
    } else if (showImprove && isImprovable(attempt)) {
      options.push({ ...course, improveGrade: attempt.letter_grade });
    }
  });

  // Môn cải thiện đứng đầu để dễ thấy.
  return options.sort(
    (a, b) =>
      Boolean(b.improveGrade) - Boolean(a.improveGrade) ||
      a.course_code.localeCompare(b.course_code),
  );
};

const improveText = (course) =>
  course.improveGrade ? ` · Cải thiện, đang ${course.improveGrade}` : '';

/** Thuộc tính chung của ô chọn mã và ô chọn tên môn. */
const courseComboboxProps = (curriculum, options) => ({
  options,
  loading: curriculum.loading,
  getKey: (course) => course.id,
  getSearchText: courseSearchText,
  emptyMessage: 'Không còn môn phù hợp trong chương trình đào tạo',
});

function ImproveToggle({ checked, onChange, count }) {
  if (count === 0) return null;
  return (
    <label className="flex cursor-pointer items-center gap-2 py-1">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 shrink-0 accent-[rgb(var(--accent))]"
      />
      <span>
        Học cải thiện <span className="num text-fg-muted">({count} môn)</span>
      </span>
    </label>
  );
}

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

function CourseFields({ value, onChange, curriculum, options }) {
  // Chọn ở ô mã hay ô tên đều điền đủ mã, tên và số tín chỉ.
  const handleSelectCourse = (course) =>
    onChange({
      ...value,
      course_code: course.course_code,
      course_name: course.course_name,
      credits: course.credits,
    });

  const comboboxProps = {
    ...courseComboboxProps(curriculum, options),
    onSelect: handleSelectCourse,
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
          getDescription={(course) => `${course.course_name}${improveText(course)}`}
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
          getDescription={(course) =>
            `${course.course_code} · ${course.credits} tín chỉ${improveText(course)}`
          }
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
            disabled
            className="input-field num"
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

/** Một môn trong học kỳ: đổi mã, tên hoặc điểm là lưu ngay. */
function CourseRow({ course, curriculum, options, saving, onUpdate, onDelete }) {
  const comboboxProps = {
    ...courseComboboxProps(curriculum, options),
    floating: true,
    onSelect: (selected) => {
      if (selected.course_code === course.course_code) return;
      onUpdate(course, {
        course_code: selected.course_code,
        course_name: selected.course_name,
        credits: selected.credits,
      });
    },
  };
  const letter = course.letter_grade || getLetterFromScore(course.score);
  const codeBox = (suffix) => (
    <Combobox
      {...comboboxProps}
      id={`code-${suffix}-${course.id}`}
      ariaLabel={`Mã học phần của môn ${course.course_name}`}
      value={course.course_code}
      getLabel={(item) => item.course_code}
      getDescription={(item) => `${item.course_name}${improveText(item)}`}
      inputClassName="num"
    />
  );

  return (
    <motion.tr
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      aria-busy={saving}
    >
      <td className="table-cell hidden w-40 sm:table-cell">{codeBox('wide')}</td>
      <td className="table-cell">
        <Combobox
          {...comboboxProps}
          id={`name-${course.id}`}
          ariaLabel={`Tên học phần ${course.course_code}`}
          value={course.course_name}
          getLabel={(item) => item.course_name}
          getDescription={(item) =>
            `${item.course_code} · ${item.credits} tín chỉ${improveText(item)}`
          }
        />
        <div className="mt-2 grid grid-cols-[1fr_4.5rem] gap-2 sm:hidden">
          {codeBox('narrow')}
          <CreditField course={course} />
        </div>
      </td>
      <td className="table-cell hidden w-20 px-2 sm:table-cell">
        <CreditField course={course} />
      </td>
      <td className="table-cell w-24 px-2">
        <select
          value={letter}
          disabled={saving}
          onChange={(e) => onUpdate(course, { score: getScoreFromLetter(e.target.value) })}
          aria-label={`Điểm chữ của môn ${course.course_name}`}
          className={`input-field num font-semibold ${GRADE_STYLES[letter] || ''}`}
        >
          {GRADE_OPTIONS.map((grade) => (
            <option key={grade.letter} value={grade.letter} className="bg-surface text-fg">
              {grade.letter}
            </option>
          ))}
        </select>
        <p className="num mt-0.5 text-center text-xs text-fg-muted sm:hidden">
          {course.grade_point.toFixed(1)}
        </p>
      </td>
      <td className="table-cell num hidden text-right font-semibold sm:table-cell">
        {course.grade_point.toFixed(1)}
      </td>
      <td className="table-cell pl-0 pr-2">
        <button
          type="button"
          onClick={() => onDelete(course.id, course.course_name)}
          className="btn-icon hover:text-danger"
          title="Xóa"
          aria-label={`Xóa môn ${course.course_name}`}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </td>
    </motion.tr>
  );
}

/** Số tín chỉ đi theo môn đã chọn, không sửa tay. */
function CreditField({ course }) {
  return (
    <input
      type="text"
      value={course.credits}
      disabled
      aria-label={`Số tín chỉ của môn ${course.course_name}`}
      className="input-field num"
    />
  );
}

function SemesterDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [semester, setSemester] = useState(null);
  const [gpaSummary, setGpaSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [showImprove, setShowImprove] = useState(false);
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

  // Môn học kỳ này lấy từ dữ liệu mới nhất, các học kỳ khác lấy từ tổng hợp GPA.
  const semesterCourses = [...(semester?.courses || [])].sort((a, b) => a.id - b.id);
  const otherCourses = (gpaSummary?.semesters || [])
    .filter((item) => item.id !== semester?.id)
    .flatMap((item) => item.courses);

  /** Môn chọn được cho một dòng (excludeId) hoặc cho môn thêm mới. */
  const getOptions = (excludeId, includeImprove = showImprove) => {
    const inSemester = semesterCourses.filter((course) => course.id !== excludeId);
    return getAvailableCourses({
      catalog: curriculumCourses,
      best: getBestAttempts([...otherCourses, ...inSemester]),
      semesterCodes: new Set(inSemester.map((course) => normalizeCode(course.course_code))),
      showImprove: includeImprove,
    });
  };

  const addOptions = getOptions();
  const improveCount = getOptions(undefined, true).filter((item) => item.improveGrade).length;
  // Kho môn học chỉ thêm được môn có trong chương trình đào tạo.
  const catalogOptions = addOptions.filter((course) => typeof course.id === 'number');
  const catalogCourses = catalogOptions.filter((course) =>
    matchesSearch(courseSearchText(course), catalogSearch),
  );
  const selectedIds = selectedCourses.filter((courseId) =>
    catalogOptions.some((course) => course.id === courseId),
  );

  const toggleCourseSelection = (courseId) => {
    setSelectedCourses(prev =>
      prev.includes(courseId)
        ? prev.filter(id => id !== courseId)
        : [...prev, courseId]
    );
  };

  const selectAllFiltered = () => {
    setSelectedCourses(catalogCourses.map((course) => course.id));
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
    if (selectedIds.length === 0) {
      notify.warning('Vui lòng chọn ít nhất một môn học');
      return;
    }

    try {
      await catalogAPI.bulkAdd({
        semester_id: parseInt(id),
        course_ids: selectedIds,
        default_score: 0
      });
      notify.success(`Đã thêm ${selectedIds.length} môn học!`);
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
    if (!addOptions.some((course) => course.course_code === newCourse.course_code)) {
      notify.warning('Môn này đã học. Tích "Học cải thiện" nếu muốn học lại');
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

  const handleUpdateCourse = async (course, changes) => {
    setSavingId(course.id);
    try {
      const response = await courseAPI.update(course.id, changes);
      setSemester((current) => ({
        ...current,
        courses: current.courses.map((item) => (item.id === course.id ? response.data : item)),
      }));
      notify.success('Cập nhật môn học thành công!');
      await Promise.all([fetchSemester(), fetchGpaSummary()]);
    } catch (error) {
      notify.error(getErrorMessage(error, 'Không thể cập nhật môn học'));
    } finally {
      setSavingId(null);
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

  const courses = semesterCourses;
  const curriculum = {
    courses: curriculumCourses,
    // Chưa có tổng hợp GPA thì chưa biết môn nào đã học.
    loading: curriculumLoading || !gpaSummary,
    error: curriculumError,
    retry: fetchCurriculum,
  };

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
          <ImproveToggle checked={showImprove} onChange={setShowImprove} count={improveCount} />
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
                  <th scope="col" className="table-head hidden px-2 text-left sm:table-cell">
                    <abbr title="Tín chỉ" className="no-underline">TC</abbr>
                  </th>
                  <th scope="col" className="table-head px-2 text-center">Điểm chữ</th>
                  <th scope="col" className="table-head hidden text-right sm:table-cell">Hệ 4</th>
                  <th scope="col" className="table-head w-px">
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <AnimatePresence initial={false}>
                  {courses.map((course) => (
                    <CourseRow
                      key={course.id}
                      course={course}
                      curriculum={curriculum}
                      options={getOptions(course.id)}
                      saving={savingId === course.id}
                      onUpdate={handleUpdateCourse}
                      onDelete={handleDeleteCourse}
                    />
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
        {curriculumError && (
          <div className="border-t border-line p-3">
            <CurriculumError onRetry={fetchCurriculum} />
          </div>
        )}
      </section>

      <Modal open={showAddModal} onClose={() => setShowAddModal(false)} title="Thêm môn học">
        <form onSubmit={handleAddCourse} className="space-y-4">
          <CourseFields
            value={newCourse}
            onChange={setNewCourse}
            curriculum={curriculum}
            options={addOptions}
          />
          <ImproveToggle checked={showImprove} onChange={setShowImprove} count={improveCount} />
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
                Đã chọn <span className="num font-semibold text-fg">{selectedIds.length}</span> môn
              </span>
            </div>
            <div className="mt-2">
              <ImproveToggle checked={showImprove} onChange={setShowImprove} count={improveCount} />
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
              disabled={selectedIds.length === 0}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              Thêm {selectedIds.length > 0 ? `${selectedIds.length} môn` : 'môn học'}
            </button>
          </>
        }
      >
        {/* Chiều cao cố định để hộp thoại không nhảy khi tìm kiếm */}
        <div className="h-[45dvh]">
          {curriculum.loading ? (
            <Spinner className="h-full" />
          ) : curriculumError ? (
            <CurriculumError onRetry={fetchCurriculum} />
          ) : catalogCourses.length === 0 ? (
            <p className="py-12 text-center text-fg-muted">
              Không còn môn chưa học nào phù hợp. Thử mã hoặc tên khác.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {catalogCourses.map((course) => {
                const isSelected = selectedCourses.includes(course.id);

                return (
                  <li key={course.id}>
                    <label
                      className={`flex cursor-pointer items-center gap-3 rounded-md px-2 py-2.5 ${
                        isSelected ? 'bg-accent/10' : 'hover:bg-subtle'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleCourseSelection(course.id)}
                        className="h-4 w-4 shrink-0 accent-[rgb(var(--accent))]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block break-words font-medium">{course.course_name}</span>
                        <span className="num block text-xs text-fg-muted">
                          {course.course_code}
                          {course.improveGrade && (
                            <span className="font-sans text-warning">{improveText(course)}</span>
                          )}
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
