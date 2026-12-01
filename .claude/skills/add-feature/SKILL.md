---
name: add-feature
description: Quy trình chuẩn khi thêm hoặc sửa tính năng fullstack trong dự án GPA Calculator (SQL cho Supabase, model, schema, crud, router FastAPI, pytest, axios và trang React). Dùng khi yêu cầu cần đổi database, thêm hoặc sửa endpoint, hoặc nối giao diện với API.
---

# Thêm / sửa tính năng fullstack

Đọc `CLAUDE.md` và các file cùng loại đang có trước khi viết. Mẫu tham chiếu: `semester` (model, schema, crud, router) và `frontend/src/pages/SemesterDetail.jsx`.

Làm theo thứ tự: **Database → Backend → Test → Frontend → Kiểm tra**. Bỏ qua bước không liên quan và nói rõ đã bỏ qua.

Đoạn code dưới đây dùng tài nguyên giả định `Note`; thay bằng tên thật.

## 1. Database

**Thêm cột hoặc sửa bảng đã có: bắt buộc tạo file SQL và cập nhật model trong cùng thay đổi.** `create_all` không thêm hay sửa cột, và dự án không có cấu hình Alembic.

- Đặt tên `backend/sql/NNN_mo_ta_ngan.sql`, ví dụ `001_add_note_to_courses.sql`. Lấy số lớn nhất đang có cộng 1; chưa có file đánh số thì bắt đầu từ `001`. Giữ nguyên tên các file cũ không đánh số.
- Chỉ **tạo file mới**. Không sửa hoặc xóa file trong `backend/sql/`, `EncryptedFloat` hay `scripts/reencrypt_scores.py` đã có, trừ khi được yêu cầu.
- Viết cho PostgreSQL và chạy lại được: `IF NOT EXISTS`, `IF EXISTS`.
- Cột `NOT NULL` trên bảng đã có dữ liệu phải kèm `DEFAULT`.
- Lệnh xóa hoặc đổi kiểu dữ liệu (`DROP`, `ALTER ... TYPE`): hỏi người dùng trước, ghi cách khôi phục trong comment.

```sql
-- 001: thêm ghi chú cho môn học. Chạy tay trong Supabase SQL Editor.
ALTER TABLE courses ADD COLUMN IF NOT EXISTS note VARCHAR;
```

- Cập nhật model trong `backend/app/models/` khớp với SQL (kiểu, `nullable`, index, khóa ngoại).
- **Bảng mới:** thêm model, khai báo trong `app/models/__init__.py` (import và `__all__`) và trong khối `from app.models import (...)` của `app/main.py`. Nên viết kèm file SQL đánh số.
- Không tự chạy SQL lên database thật. **Nhắc người dùng chạy SQL trên Supabase trước khi push**, vì push lên `main` có thể deploy code dùng cột chưa tồn tại.

## 2. Backend

### schemas/

Theo bộ `XBase`, `XCreate`, `XUpdate` (mọi trường `Optional`), `XResponse`. Không nhận `user_id` từ client.

```python
class NoteResponse(NoteBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True
```

### crud/

Dùng `db.query`. **Mọi truy vấn dữ liệu của người dùng phải lọc theo `user_id`**, kể cả đọc, sửa, xóa.

```python
def get_note(db: Session, note_id: int, user_id: int) -> Optional[Note]:
    return (
        db.query(Note)
        .filter(Note.id == note_id, Note.user_id == user_id)
        .first()
    )
```

- Bảng không có `user_id` nhưng thuộc về người dùng: kiểm tra quyền qua bảng cha, như `crud/course.py` kiểm tra qua `get_semester`. Áp dụng cả với ID cha do client gửi lên.
- Dữ liệu dùng chung (`course_catalog`, `cohorts`, `majors`, `curriculum_items`) không có chủ sở hữu. Dự án **chưa có vai trò admin**, nên trước khi thêm endpoint ghi vào các bảng này, hãy báo người dùng rằng mọi tài khoản đều gọi được.
- Không tìm thấy thì trả `None` / `False`. Lỗi nghiệp vụ thì `raise ValueError("thông báo tiếng Việt")`.
- Sửa một phần: `model_dump(exclude_unset=True)` rồi `setattr`.

### routers/

```python
router = APIRouter(prefix="/api/notes", tags=["Notes"])


@router.put("/{note_id}", response_model=NoteResponse)
def update_note(
    note_id: int,
    data: NoteUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Cập nhật ghi chú"""
    try:
        note = note_crud.update_note(db, note_id, current_user.id, data)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy ghi chú",
        )
    return note
```

| Mã | Khi nào |
|---|---|
| 201 | Tạo mới |
| 204 | Xóa thành công |
| 400 | `ValueError` từ crud, dữ liệu sai quy tắc |
| 404 | Không tồn tại **hoặc không thuộc người dùng** (không dùng 403) |
| 502 | Dịch vụ ngoài lỗi (`RuntimeError`, như gửi email) |

401 do `get_current_user` xử lý, 422 do Pydantic tự trả. `detail` viết bằng tiếng Việt.

Router mới: thêm vào `from app.routers import (...)` và `app.include_router(...)` trong `app/main.py`.

## 3. Test

Viết `backend/tests/test_<ten>.py`, dùng fixture `client`, `db`, `test_user` trong `conftest.py` (SQLite in-memory).

**Bắt buộc gắn router mới vào app test**, nếu không mọi request trả 404:

```python
# backend/tests/conftest.py
from app.routers import auth, notes

def create_test_app() -> FastAPI:
    app = FastAPI()
    app.include_router(auth.router)
    app.include_router(notes.router)
    ...
```

```python
def _headers(user):
    token = create_access_token({"sub": user.username})
    return {"Authorization": f"Bearer {token}"}
```

Tối thiểu kiểm tra:
- Thành công (đúng mã và dữ liệu).
- Không có token → 401.
- **Người dùng khác truy cập → 404** (tạo user thứ hai trong test).
- Không tồn tại → 404; vi phạm quy tắc → 400.

Lưu ý:
- Không import `app.main` trong test: import là chạy `create_all` và seed.
- Test 404 phải đi kèm test thành công trên cùng đường dẫn, tránh đạt giả do router chưa gắn.
- SQLite không kiểm tra file SQL PostgreSQL. Test đạt không có nghĩa migration đúng.

## 4. Frontend

Chỉ dùng JavaScript (`.jsx` / `.js`), **không TypeScript**.

**`src/api/axios.js`:** thêm vào object `*API` có sẵn hoặc tạo object mới. Trang không gọi `axios` trực tiếp.

```js
export const noteAPI = {
  getAll: () => api.get('/api/notes/'),
  update: (id, data) => api.put(`/api/notes/${id}`, data),
  delete: (id) => api.delete(`/api/notes/${id}`),
};
```

- Đường dẫn khớp router, kể cả dấu `/` cuối ở endpoint danh sách và tạo mới.
- Tên trường giữ `snake_case`.
- Endpoint công khai có thể trả 401 thì thêm vào `isAuthPublic` trong interceptor.

**Trang:** tạo hoặc sửa trong `src/pages/`.

```jsx
const handleDeleteNote = async (noteId) => {
  const confirmed = await confirmAction({
    title: 'Xóa ghi chú',
    message: 'Bạn có chắc muốn xóa ghi chú này?',
    confirmLabel: 'Xóa ghi chú',
  });
  if (!confirmed) return;
  try {
    await noteAPI.delete(noteId);
    notify.success('Xóa ghi chú thành công!');
    fetchNotes();
  } catch (error) {
    notify.error(getErrorMessage(error, 'Không thể xóa ghi chú'));
  }
};
```

- Mọi lệnh gọi API có `try/catch`; lỗi người dùng cần biết thì `notify.error` (`utils/notify.jsx`). `detail` của lỗi 422 là mảng, nên nếu có thể gặp 422 thì chỉ hiển thị chuỗi cố định.
- **Sau tạo / sửa / xóa, gọi lại mọi `fetch*` bị ảnh hưởng** (ví dụ đổi môn học thì gọi cả `fetchSemester` và `fetchGpaSummary`).
- Có trạng thái đang tải.
- Trang mới: thêm route trong `App.jsx` (trang cần đăng nhập đặt trong route `/` dùng `Layout`); cần menu thì thêm vào `navItems` trong `Layout.jsx`.
- Dùng class chung `sheet`, `btn-primary`, `input-field` và component `Modal` (xem skill `gpa-ui`); kiểm tra cả theme sáng và tối.
- Đổi quy đổi điểm thì sửa đủ 4 nơi ghi trong `CLAUDE.md`.

## 5. Kiểm tra trước khi báo xong

Sửa backend thì **luôn** chạy `pytest` trong `backend/`; sửa frontend thì **luôn** chạy `npm run build` trong `frontend/`.

- Giao diện, `toast`, `HTTPException(detail=...)` và docstring viết bằng tiếng Việt có dấu.
- Lệnh nào không chạy được (thiếu Python, Node...) thì nói rõ là **chưa chạy**, không báo đã đạt.
- Báo cáo: file đã đổi, kết quả kiểm tra, và việc người dùng phải làm tay (chạy file SQL nào, thêm biến môi trường nào trên Render / Vercel).
- Không commit hoặc push khi chưa được yêu cầu.
