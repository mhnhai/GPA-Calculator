// Bỏ dấu tiếng Việt và đưa về chữ thường để tìm "toan roi rac" vẫn ra "Toán rời rạc".
export const normalizeText = (text = '') =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();

/** Kiểm tra chuỗi có chứa từ khóa, không phân biệt hoa thường và dấu. */
export const matchesSearch = (text, query) =>
  normalizeText(text).includes(normalizeText(query));
