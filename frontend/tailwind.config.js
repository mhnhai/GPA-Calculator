/** Màu lấy từ biến CSS trong src/index.css, tự đổi theo theme. */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    // Góc vuông là mặc định; điều khiển chỉ bo 2px.
    borderRadius: {
      none: '0',
      DEFAULT: '2px',
      full: '9999px',
    },
    extend: {
      fontFamily: {
        sans: ['Archivo', 'system-ui', 'sans-serif'],
      },
      colors: {
        canvas: token('canvas'),
        surface: token('surface'),
        subtle: token('subtle'),
        line: {
          DEFAULT: token('line'),
          strong: token('line-strong'),
        },
        control: token('control'),
        fg: {
          DEFAULT: token('fg'),
          muted: token('fg-muted'),
        },
        board: {
          DEFAULT: token('board'),
          hover: token('board-hover'),
          fg: token('board-fg'),
          muted: token('board-muted'),
        },
        highlight: {
          DEFAULT: token('highlight'),
          fg: token('highlight-fg'),
        },
        link: token('link'),
        danger: token('danger'),
        success: token('success'),
        warning: token('warning'),
        grade: {
          a: token('grade-a'),
          'b-plus': token('grade-b-plus'),
          b: token('grade-b'),
          'c-plus': token('grade-c-plus'),
          c: token('grade-c'),
          'd-plus': token('grade-d-plus'),
          d: token('grade-d'),
          f: token('grade-f'),
        },
      },
    },
  },
  plugins: [],
}
