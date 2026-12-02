import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import notify from '../utils/notify';
import confirmAction from '../utils/confirm';
import { semesterAPI, courseAPI, catalogAPI, curriculumAPI, gpaAPI } from '../api/axios';
import { ArrowLeft, Plus, Trash2, Search, Library, RotateCcw } from 'lucide-react';
import { Board, BoardStat, PageBody } from '../components/Board';
import Combobox from '../components/Combobox';
import GradeInput from '../components/GradeInput';
import Modal from '../components/Modal';
import RollingNumber from '../components/RollingNumber';
import Spinner from '../components/Spinner';
import { matchesSearch } from '../utils/search';
import { getErrorMessage } from '../utils/errors';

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

// Điểm hệ 4 cao nhất còn được học cải thiện (B+ đến D) hoặc phải học lại (F).
const IMPROVABLE_MAX_POINT = 3.5;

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
 * điểm từ B+ đến F đã học ở học kỳ khác, kể cả môn không có trong chương trình đào tạo.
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
        className="check"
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

const focusById = (id) => requestAnimationFrame(() => document.getElementById(id)?.focus());

/**
 * Dòng thêm môn nằm dưới bảng, dùng được hoàn toàn bằng bàn phím: gõ mã hoặc tên,
 * Enter chọn môn, chọn điểm chữ, Enter để thêm rồi quay lại ô mã.
 */
function EntryRow({ curriculum, options, onAdd }) {
  const [picked, setPicked] = useState(null);
  const [letter, setLetter] = useState('');

  const submit = async (grade) => {
    setLetter(grade);
    if (!picked) {
      notify.warning('Vui lòng chọn môn học');
      focusById('entry-course');
      return;
    }
    if (!grade) {
      notify.warning('Vui lòng chọn điểm chữ');
      focusById('entry-grade');
      return;
    }
    if (!options.some((course) => course.course_code === picked.course_code)) {
      notify.warning('Môn này đã học. Tích "Học cải thiện" nếu muốn học lại');
      focusById('entry-course');
      return;
    }

    // Trả dòng nhập về trống ngay để gõ tiếp môn sau trong lúc đang lưu.
    const course = picked;
    setPicked(null);
    setLetter('');
    focusById('entry-course');
    const saved = await onAdd(course, grade);
    if (!saved) {
      setPicked((current) => current || course);
      setLetter((current) => current || grade);
    }
  };

  return (
    <div className="border-t-2 border-fg bg-subtle p-3">
      <h3 className="font-bold">Thêm môn học</h3>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <div data-grade-end className="w-full sm:w-auto sm:flex-1">
          <Combobox
            {...courseComboboxProps(curriculum, options)}
            id="entry-course"
            ariaLabel="Mã hoặc tên môn cần thêm"
            value={picked ? `${picked.course_code} · ${picked.course_name}` : ''}
            getLabel={(course) => course.course_name}
            getDescription={(course) =>
              `${course.course_code} · ${course.credits} tín chỉ${improveText(course)}`
            }
            onSelect={setPicked}
            onAfterSelect={() => document.getElementById('entry-grade')?.focus()}
            selectOnTab
            floating
            placeholder="Gõ mã hoặc tên môn"
          />
        </div>
        <span className="num mr-auto w-12 text-fg-muted sm:mr-0 sm:text-right">
          {picked ? `${picked.credits} TC` : '– TC'}
        </span>
        <GradeInput
          id="entry-grade"
          value={letter}
          options={GRADE_OPTIONS}
          onCommit={setLetter}
          onEnter={submit}
          ariaLabel="Điểm chữ của môn cần thêm"
          className="w-20"
        />
        <button type="button" onClick={() => submit(letter)} className="btn-primary">
          <Plus className="h-4 w-4" />
          Thêm
        </button>
      </div>
      <p className="mt-2 text-xs text-fg-muted [@media(pointer:coarse)]:hidden">
        Enter chọn môn, gõ chữ hoặc mở danh sách bằng mũi tên để chọn điểm, Enter để thêm.
        Trong cột điểm: Enter xuống dòng, Esc trả lại điểm cũ.
      </p>
      {curriculum.error && (
        <div className="mt-2">
          <CurriculumError onRetry={curriculum.retry} />
        </div>
      )}
    </div>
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
        <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-3 sm:hidden">
          {codeBox('narrow')}
          <span className="num text-fg-muted">{course.credits} TC</span>
        </div>
      </td>
      <td className="table-cell num hidden w-14 text-right sm:table-cell">{course.credits}</td>
      <td className="table-cell w-24 text-center">
        <GradeInput
          value={letter}
          options={GRADE_OPTIONS}
          onCommit={(next) => onUpdate(course, { score: getScoreFromLetter(next) })}
          ariaLabel={`Điểm chữ của môn ${course.course_name}`}
          className="w-20"
        />
        <p className="num mt-0.5 text-xs text-fg-muted sm:hidden">
          {course.grade_point.toFixed(1)}
        </p>
      </td>
      <td className="table-cell figure hidden w-16 text-right text-xl sm:table-cell">
        {course.grade_point.toFixed(1)}
      </td>
      <td className="table-cell w-px pr-0">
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

function SemesterDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [semester, setSemester] = useState(null);
  const [gpaSummary, setGpaSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [showImprove, setShowImprove] = useState(false);
  // Mã môn đang được lưu từ dòng nhập, tạm ẩn khỏi danh sách chọn.
  const [pendingCodes, setPendingCodes] = useState([]);
  // Nhập nhanh tạo nhiều lượt tải chồng nhau: chỉ nhận kết quả của lượt mới nhất.
  const semesterRequest = useRef(0);
  const summaryRequest = useRef(0);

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
    const request = ++semesterRequest.current;
    try {
      const response = await semesterAPI.getOne(id);
      if (request !== semesterRequest.current) return;
      setSemester(response.data);
    } catch (error) {
      notify.error('Không thể tải dữ liệu học kỳ');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const fetchGpaSummary = async () => {
    const request = ++summaryRequest.current;
    try {
      const response = await gpaAPI.getSummary();
      if (request !== summaryRequest.current) return;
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

  /** Lưu môn từ dòng nhập. Trả về false nếu lưu lỗi để dòng nhập giữ lại nội dung. */
  const handleAddCourse = async (course, letter) => {
    const code = normalizeCode(course.course_code);
    setPendingCodes((current) => [...current, code]);
    const score = getScoreFromLetter(letter);
    const credits = parseInt(course.credits) || 1;

    try {
      await courseAPI.create({
        course_code: course.course_code,
        course_name: course.course_name,
        credits: credits,
        score: score,
        semester_id: parseInt(id)
      });
      notify.success('Thêm môn học thành công!');
      Promise.all([fetchSemester(), fetchGpaSummary()]).finally(() =>
        setPendingCodes((current) => current.filter((item) => item !== code)),
      );
      return true;
    } catch (error) {
      notify.error('Không thể thêm môn học');
      setPendingCodes((current) => current.filter((item) => item !== code));
      return false;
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
    const confirmed = await confirmAction({
      title: 'Xóa môn học',
      message: `Bạn có chắc muốn xóa môn "${courseName}"?`,
      confirmLabel: 'Xóa môn học',
    });
    if (!confirmed) return;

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

  const entryOptions = addOptions.filter(
    (course) => !pendingCodes.includes(normalizeCode(course.course_code)),
  );
  const overLimit = semester?.total_credits > semester?.max_credits;

  return (
    <div>
      <Board aria-label="Số liệu học kỳ">
        <Link
          to="/dashboard"
          className="-ml-1 inline-flex items-center gap-1.5 px-1 py-1 text-board-muted hover:text-board-fg"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Bảng điểm
        </Link>
        <h1 className="page-title mt-2">{semester?.name}</h1>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
          <div>
            <p className="text-base font-semibold text-board-muted">GPA học kỳ</p>
            <p className="mt-2">
              {semester?.total_credits ? (
                <RollingNumber value={semester.semester_gpa || 0} className="text-8xl" />
              ) : (
                <span className="figure text-8xl text-board-muted">—</span>
              )}
              <span className="figure ml-2 text-3xl text-board-muted">/ 4.00</span>
            </p>
          </div>
          <dl className="flex flex-wrap gap-x-10 gap-y-7">
            <BoardStat label="GPA tích lũy">
              {gpaSummary?.total_credits ? (
                <RollingNumber value={gpaSummary.cumulative_gpa || 0} />
              ) : (
                '—'
              )}
            </BoardStat>
            <BoardStat label={overLimit ? 'Vượt tín chỉ tối đa' : 'Tín chỉ học kỳ'}>
              <span className={overLimit ? 'bg-highlight px-1 text-highlight-fg' : ''}>
                {semester?.total_credits || 0}/{semester?.max_credits}
              </span>
            </BoardStat>
            <BoardStat label="Số môn học">{courses.length}</BoardStat>
          </dl>
        </div>
      </Board>

      <PageBody>
        {/* Danh sách môn học */}
        <section data-grade-scope>
          <div className="sheet-head">
            <h2 className="section-title mr-auto">Môn học</h2>
            <ImproveToggle checked={showImprove} onChange={setShowImprove} count={improveCount} />
            <button
              type="button"
              onClick={() => setShowCatalogModal(true)}
              className="btn-secondary w-full sm:w-auto"
            >
              <Library className="h-4 w-4" />
              Chọn từ kho
            </button>
          </div>

          {courses.length === 0 ? (
            <div className="border-t border-fg py-10 text-center">
              <h3 className="text-base font-bold">Chưa có môn học nào</h3>
              <p className="mt-1 text-fg-muted">
                Thêm môn đầu tiên ở dòng bên dưới hoặc chọn nhiều môn từ kho để xem GPA.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th scope="col" className="table-head hidden text-left sm:table-cell">Mã học phần</th>
                    <th scope="col" className="table-head text-left">Môn học</th>
                    <th scope="col" className="table-head hidden text-right sm:table-cell">
                      <abbr title="Tín chỉ" className="no-underline">TC</abbr>
                    </th>
                    <th scope="col" className="table-head text-center">Điểm chữ</th>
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
          <EntryRow curriculum={curriculum} options={entryOptions} onAdd={handleAddCourse} />
        </section>
      </PageBody>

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
                <button type="button" onClick={selectAllFiltered} className="link py-1">
                  Chọn tất cả
                </button>
                <button
                  type="button"
                  onClick={deselectAll}
                  className="py-1 text-fg-muted hover:text-fg"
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
                      className={`flex cursor-pointer items-center gap-3 px-2 py-2.5 ${
                        isSelected ? 'bg-board/10' : 'hover:bg-subtle'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleCourseSelection(course.id)}
                        className="check"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block break-words font-medium">{course.course_name}</span>
                        <span className="num block text-xs text-fg-muted">
                          {course.course_code}
                          {course.improveGrade && (
                            <span className="text-warning">{improveText(course)}</span>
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
