from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.crud import transcript as transcript_crud
from app.db.session import get_db
from app.models.user import User
from app.schemas.transcript import (
    TranscriptImport,
    TranscriptImportResult,
    TranscriptPreview,
)
from app.utils.transcript import TranscriptError, check_major, parse_transcript

router = APIRouter(prefix="/api/transcripts", tags=["Transcripts"])

MAX_FILE_SIZE = 5 * 1024 * 1024


@router.post("/preview", response_model=TranscriptPreview)
def preview_transcript(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Đọc file bảng điểm PDF và xem trước thay đổi (không lưu gì)"""
    content = file.file.read(MAX_FILE_SIZE + 1)
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File lớn quá 5 MB",
        )
    try:
        parsed = parse_transcript(content)
        major = current_user.major
        check_major(parsed["student"], major.name if major else None)
    except TranscriptError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    return transcript_crud.preview_transcript(db, current_user.id, parsed)


@router.post("/import", response_model=TranscriptImportResult)
def import_transcript(
    data: TranscriptImport,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Lưu các học kỳ và môn học đã xác nhận từ bảng điểm"""
    try:
        return transcript_crud.import_transcript(db, current_user.id, data)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
