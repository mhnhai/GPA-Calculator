// Chỉ chứa cách hiển thị. Bảng quy đổi điểm vẫn nằm ở các file ghi trong CLAUDE.md.
// Viết đủ tên class để Tailwind sinh được.

export const GRADE_STYLES = {
  A: 'border-grade-a/30 bg-grade-a/10 text-grade-a',
  'B+': 'border-grade-b-plus/30 bg-grade-b-plus/10 text-grade-b-plus',
  B: 'border-grade-b/30 bg-grade-b/10 text-grade-b',
  'C+': 'border-grade-c-plus/30 bg-grade-c-plus/10 text-grade-c-plus',
  C: 'border-grade-c/30 bg-grade-c/10 text-grade-c',
  'D+': 'border-grade-d-plus/30 bg-grade-d-plus/10 text-grade-d-plus',
  D: 'border-grade-d/30 bg-grade-d/10 text-grade-d',
  F: 'border-grade-f/30 bg-grade-f/10 text-grade-f',
};

// Ngưỡng xếp loại theo bảng "Phân loại học lực" trong GradeTable.jsx.
export const CLASSIFICATIONS = [
  { min: 3.6, label: 'Xuất sắc', range: '≥ 3.6', grade: 'A' },
  { min: 3.2, label: 'Giỏi', range: '3.2 – 3.59', grade: 'B+' },
  { min: 2.5, label: 'Khá', range: '2.5 – 3.19', grade: 'C+' },
  { min: 2.0, label: 'Trung bình', range: '2.0 – 2.49', grade: 'D+' },
];

/** Trả về xếp loại ứng với GPA, hoặc null nếu dưới 2.0. */
export const getClassification = (gpa) =>
  CLASSIFICATIONS.find((item) => gpa >= item.min) || null;
