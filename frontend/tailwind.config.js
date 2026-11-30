/** Màu lấy từ biến CSS trong src/index.css, tự đổi theo theme. */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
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
        accent: {
          DEFAULT: token('accent'),
          hover: token('accent-hover'),
          fg: token('accent-fg'),
          text: token('accent-text'),
        },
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
