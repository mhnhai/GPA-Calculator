import { Board, PageBody } from '../components/Board';
import GradeBadge from '../components/GradeBadge';
import { CLASSIFICATIONS, GRADE_STYLES } from '../utils/grades';

const gradeData = [
  { range: '9.0 - 10.0', letter: 'A', point: 4.0 },
  { range: '8.0 - 8.9', letter: 'B+', point: 3.5 },
  { range: '7.0 - 7.9', letter: 'B', point: 3.0 },
  { range: '6.5 - 6.9', letter: 'C+', point: 2.5 },
  { range: '5.5 - 6.4', letter: 'C', point: 2.0 },
  { range: '5.0 - 5.4', letter: 'D+', point: 1.5 },
  { range: '4.0 - 4.9', letter: 'D', point: 1.0 },
  { range: '< 4.0', letter: 'F', point: 0.0 },
];

const exampleCourses = [
  { name: 'Toán cao cấp', credits: 3, point: 3.5, total: 10.5 },
  { name: 'Lập trình C', credits: 4, point: 4.0, total: 16.0 },
  { name: 'Vật lý đại cương', credits: 3, point: 3.0, total: 9.0 },
];

function GradeTable() {
  return (
    <div>
      <Board>
        <h1 className="page-title">Bảng quy đổi điểm</h1>
        <p className="mt-1 text-board-muted">
          Quy đổi điểm số thang 10 sang điểm chữ và thang điểm 4.
        </p>
      </Board>

      <PageBody className="space-y-8">
        <p className="border-l-4 border-board bg-subtle px-4 py-3 font-semibold">
          Người dùng không cần nhập 24TC bao gồm 8TC GDQP, 10TC AVCB, 3TC Thể chất, 3TC Tin học
        </p>

        <div className="grid items-start gap-5 md:grid-cols-2 md:gap-8">
          <section className="sheet overflow-x-auto">
            <table className="w-full">
              <caption className="section-title py-3 text-left">
                Quy đổi điểm
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="table-head text-left">Thang 10</th>
                  <th scope="col" className="table-head text-center">Điểm chữ</th>
                  <th scope="col" className="table-head text-right">Thang 4</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {gradeData.map((grade) => (
                  <tr key={grade.letter}>
                    <td className="table-cell num">{grade.range}</td>
                    <td className="table-cell text-center">
                      <GradeBadge letter={grade.letter} />
                    </td>
                    <td className="table-cell num text-right font-semibold">
                      {grade.point.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <div className="space-y-8">
            <section className="sheet overflow-x-auto">
              <table className="w-full">
                <caption className="section-title py-3 text-left">
                  Xếp loại học lực theo GPA
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="table-head text-left">Xếp loại</th>
                    <th scope="col" className="table-head text-right">GPA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {CLASSIFICATIONS.map((item) => (
                    <tr key={item.label}>
                      <td className="table-cell">
                        <span
                          className={`inline-flex rounded border px-2 py-0.5 text-xs font-bold ${GRADE_STYLES[item.grade]}`}
                        >
                          {item.label}
                        </span>
                      </td>
                      <td className="table-cell num text-right">{item.range}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="sheet pt-3">
              <h2 className="section-title">Công thức điểm trung bình chung học kỳ</h2>
              <p className="num mt-3 bg-subtle px-3 py-3 text-base">
                ĐTBCHK = Σ(a<sub>i</sub> × X<sub>i</sub>) / Σ(a<sub>i</sub>)
              </p>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                <dt className="num">ĐTBCHK</dt>
                <dd className="text-fg-muted">Điểm trung bình chung học kỳ</dd>
                <dt className="num">a<sub>i</sub></dt>
                <dd className="text-fg-muted">Số tín chỉ của môn học thứ i</dd>
                <dt className="num">X<sub>i</sub></dt>
                <dd className="text-fg-muted">Điểm hệ 4 của môn học thứ i</dd>
              </dl>
            </section>
          </div>
        </div>

        <section className="sheet">
          <div className="overflow-x-auto">
            <table className="w-full">
              <caption className="section-title py-3 text-left">
                Ví dụ minh họa
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="table-head text-left">Môn học</th>
                  <th scope="col" className="table-head text-right">Tín chỉ (a)</th>
                  <th scope="col" className="table-head text-right">Hệ 4 (X)</th>
                  <th scope="col" className="table-head text-right">a × X</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {exampleCourses.map((course) => (
                  <tr key={course.name}>
                    <td className="table-cell">{course.name}</td>
                    <td className="table-cell num text-right">{course.credits}</td>
                    <td className="table-cell num text-right">{course.point.toFixed(1)}</td>
                    <td className="table-cell num text-right">{course.total.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-fg bg-subtle font-semibold">
                <tr>
                  <th scope="row" className="table-cell text-left">Tổng</th>
                  <td className="table-cell num text-right">10</td>
                  <td className="table-cell" />
                  <td className="table-cell num text-right">35.5</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="border-t border-fg px-2 py-3">
            Kết quả: <span className="num">ĐTBCHK = 35.5 / 10 = </span>
            <span className="num text-lg font-semibold">3.55</span>
          </p>
        </section>
      </PageBody>
    </div>
  );
}

export default GradeTable;
