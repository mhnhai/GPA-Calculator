# CLAUDE.md

Ứng dụng tính GPA cho sinh viên. Monorepo gồm `backend/` (API) và `frontend/` (SPA).
Giao diện, thông báo lỗi và docstring viết bằng tiếng Việt.

## 1. Tech Stack & Architecture

- **Backend:** Python 3.11, FastAPI 0.104, SQLAlchemy 2.0 (dùng `db.query`), Pydantic 2, python-jose (JWT HS256), passlib/bcrypt, httpx (gửi email qua Brevo).
- **Frontend:** JavaScript (JSX), React 18, Vite 5, React Router 6, Axios, Tailwind 3, framer-motion, lucide-react, react-hot-toast.
- **Database:** PostgreSQL (Supabase). Test dùng SQLite in-memory.
- **Deploy:** backend trên Render (`rootDir: backend`), frontend trên Vercel (Root Directory `frontend`, cấu hình trên dashboard).

**Luồng dữ liệu:** page React → hàm API trong `src/api/axios.js` → router `/api/*` → `crud/` → model SQLAlchemy → PostgreSQL. Response được định dạng bằng schema Pydantic.

**Xác thực:** `POST /api/auth/login` (form-urlencoded) trả access token (15 phút) và refresh token (7 ngày). Frontend lưu access token ở `localStorage.token`, gửi qua header `Bearer`. Gặp 401 thì xóa token và chuyển về `/login`. Frontend **chưa** lưu hay gọi refresh token.

**Quên mật khẩu:** OTP 6 số qua email (lưu dạng hash) → `verify-otp` trả `reset_token` → `reset-password`.

**Dữ liệu chính:** `User` → `Semester` → `Course`. `Cohort` → `Major` → `CurriculumItem` → `CourseCatalog`. `Major.parent_id` trỏ tới nhóm môn chung được kế thừa; `Major.required_credits` là số tín chỉ tốt nghiệp. `CurriculumItem.group_id` → `CourseGroup` (NULL là môn bắt buộc); định mức tự chọn của ngành ở `MajorGroupRequirement`. Môn `is_conditional` bị ẩn khỏi `/api/curriculum/me`. Seed đồng bộ (kể cả xóa) CTĐT theo `seed/curriculum_data.py` mỗi lần khởi động.

**Khi khởi động** (`app/main.py`): chạy `Base.metadata.create_all`, rồi seed kho môn học, khóa, ngành và chương trình đào tạo. Import app là đã đụng tới database.

## 2. Project Structure

```
backend/app/
  main.py      tạo app, CORS, gắn router, /health, /health/db, seed
  core/        config (Settings), security (JWT, mật khẩu), deps (get_current_user), encryption
  db/          engine, get_db, Base, types (EncryptedFloat)
  models/      model SQLAlchemy
  schemas/     schema Pydantic (request/response)
  routers/     endpoint HTTP, đổi lỗi thành HTTPException
  crud/        truy vấn và logic nghiệp vụ
  services/    tích hợp ngoài (email.py)
  utils/       gpa.py: quy đổi điểm, tính GPA; transcript.py: đọc bảng điểm PDF; goal.py: tính mục tiêu GPA
  seed/        dữ liệu khởi tạo
backend/sql/       script SQL chạy tay
backend/scripts/   script tiện ích
backend/tests/     pytest

frontend/src/
  main.jsx     Router, ThemeProvider, AuthProvider, Toaster
  App.jsx      khai báo route, PrivateRoute / PublicRoute
  api/         axios instance, interceptor, các object *API
  context/     AuthContext, ThemeContext
  components/  Layout, Modal, Combobox, Dropdown, AppToaster, ConfirmDialog, ImportTranscriptModal, AuthShell, Board, GradeBadge, GradeInput, RollingNumber, Spinner
  utils/       notify.jsx (thông báo), grades.js (màu điểm, xếp loại), errors.js, search.js, floatingList.js, confirm.js
  pages/       mỗi màn hình một file
  index.css    Tailwind, biến CSS cho theme, class dùng chung
```

`render.yaml` ở thư mục gốc. `.github/workflows/`: `backend-docker.yml` (chỉ build Docker image khi push/PR vào `main`, không chạy test), `keep-supabase-alive.yml` (gọi `/health/db` hằng ngày).

## 3. Key Commands

Backend (chạy trong `backend/`):

```bash
pip install -r requirements-dev.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000      # thêm --reload khi dev
pytest
docker build . --file Dockerfile
```

Frontend (chạy trong `frontend/`):

```bash
npm install
npm run dev        # cổng 3000
npm run build      # ra dist/
npm run preview
```

- **Lint/format:** chưa cấu hình. Frontend cũng chưa có test.
- **Migration:** `alembic` có trong requirements nhưng **không có cấu hình Alembic**. `create_all` chỉ tạo bảng mới, không thêm hay sửa cột. Đổi schema bảng đã có thì viết file trong `backend/sql/` và chạy tay trong Supabase SQL Editor.
- `package-lock.json` không có trong repo.

**Biến môi trường**
- Backend (`.env` hoặc môi trường, xem `core/config.py`): `DATABASE_URL`, `SECRET_KEY`, `ALLOWED_ORIGINS` (phân tách bằng dấu phẩy), `BREVO_API_KEY`, `EMAIL_FROM` (người gửi đã xác minh trên Brevo), `OTP_EXPIRE_MINUTES`, `RESET_TOKEN_EXPIRE_MINUTES`, `OTP_MAX_ATTEMPTS`, `OTP_RESEND_COOLDOWN_SECONDS`, `ADMIN_API_KEY` (khóa cho API quản trị, header `X-Admin-Key`; để trống thì tắt).
- Frontend: `VITE_API_URL` (mặc định `http://localhost:8000`).
- Không có `BREVO_API_KEY` thì OTP được in ra log.

## 4. Code Conventions

**Đặt tên**
- Python: file, hàm, biến `snake_case`; class `PascalCase`; hằng `UPPER_SNAKE`. Router đặt theo số nhiều (`courses.py`), model/crud phần lớn số ít (`course.py`).
- Schema: `XBase`, `XCreate`, `XUpdate`, `XResponse`.
- React: component và file `.jsx` dùng `PascalCase`; hàm/biến `camelCase`; handler `handleX`, tải dữ liệu `fetchX`.
- JSON giữa hai bên giữ `snake_case`.

**Pattern backend**
- Phân lớp router → crud → model. Không có lớp repository; `services/` chỉ dùng cho email.
- DI bằng `Depends(get_db)` và `Depends(get_current_user)`.
- Router khai báo `APIRouter(prefix="/api/...", tags=[...])`. Tạo mới trả 201, xóa trả 204.
- Dữ liệu của user phải lọc theo `user_id` trong `crud` (môn học kiểm tra quyền qua học kỳ).
- Cập nhật một phần: `model_dump(exclude_unset=True)` + `setattr`.
- Schema response dùng `class Config: from_attributes = True`.

**Xử lý lỗi backend**
- `crud` trả `None`/`False` khi không tìm thấy → router ném `HTTPException` 404.
- Lỗi nghiệp vụ: `crud` ném `ValueError` → router trả 400. Gửi email lỗi (`RuntimeError`) → 502.
- `detail` viết bằng tiếng Việt.

**Pattern frontend**
- Function component; state cục bộ bằng `useState`/`useEffect`; state toàn cục bằng Context (`useAuth`, `useTheme`).
- Gọi API qua các object trong `api/axios.js`, thêm endpoint mới tại đó.
- Thông báo dùng `notify` trong `utils/notify.jsx` (trang không import `react-hot-toast`): lỗi trong `try/catch` dùng `notify.error`, thành công `notify.success`, nhập liệu chưa đúng `notify.warning`, ngoài ra có `info`, `loading`; xác nhận xóa bằng `await confirmAction(...)` (`utils/confirm.js`), không dùng `window.confirm`.
- Sau khi thêm/sửa/xóa thì gọi lại hàm `fetch*`.
- Style bằng class Tailwind và token màu (`bg-surface`, `text-fg-muted`, `border-line`...), không dùng bảng màu mặc định như `slate`. Class chung: `board`, `sheet`, `figure`, `btn-primary`, `btn-secondary`, `btn-ghost`, `btn-icon`, `input-field`. Theme sáng/tối đổi bằng biến CSS trong `index.css`. Hệ thống thiết kế ghi ở `DESIGN.md`.

**Test:** `tests/conftest.py` đặt biến môi trường trước khi import `app.*`, và app test **chỉ gắn router `auth`**. Test router khác thì phải gắn thêm.

## Lưu ý khi sửa code

- Bảng quy đổi điểm lặp ở 4 nơi, đổi thì sửa đủ: `backend/app/utils/gpa.py` (logic tính), `backend/app/routers/gpa.py` (`/grade-table`), `frontend/src/pages/SemesterDetail.jsx`, `frontend/src/pages/GradeTable.jsx`.
- Mã hóa điểm **hiện không dùng**: `Course.score` là `Float`, `EncryptedFloat` không được model nào tham chiếu. `scripts/reencrypt_scores.py` và `sql/encrypt_course_scores.sql` là phần còn lại; `sql/revert_score_to_float.sql` đổi cột về kiểu số.
- `SECRET_KEY` dùng để ký JWT; đổi key làm mọi token hết hiệu lực.
- Không có vai trò admin cho tài khoản: các endpoint ghi của `cohorts`, `majors`, `curriculum` chỉ yêu cầu đăng nhập. Riêng `/api/announcements/admin` dùng `require_admin_key`.


## Quy tắc bắt buộc khi sửa code
- Không tự ý sửa đổi hoặc xóa các file liên quan đến mã hóa điểm cũ (`EncryptedFloat`, `scripts/reencrypt_scores.py`, `sql/*`) trừ khi được yêu cầu.
- Khi sửa bảng quy đổi điểm, phải cập nhật đồng bộ cả 4 file: `backend/app/utils/gpa.py`, `backend/app/routers/gpa.py`, `frontend/src/pages/SemesterDetail.jsx` và `frontend/src/pages/GradeTable.jsx`.
- Toàn bộ giao diện, thông báo `toast`, `HTTPException(detail=...)` và docstring phải viết bằng tiếng Việt có dấu.
- Sau khi sửa backend, luôn chạy `pytest` trong `backend/`; sau khi sửa frontend, luôn chạy `npm run build` trong `frontend/` để đảm bảo không lỗi cú pháp JSX/import.