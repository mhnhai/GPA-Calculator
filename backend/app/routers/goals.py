from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.crud import goal as goal_crud
from app.db.session import get_db
from app.models.user import User
from app.schemas.goal import GoalResponse, GoalUpdate, PlannedGradeUpdate

router = APIRouter(prefix="/api/goals", tags=["Goals"])


@router.get("/me", response_model=GoalResponse)
def get_my_goal(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mục tiêu GPA tốt nghiệp, các môn còn lại và GPA dự kiến"""
    return goal_crud.get_goal(db, current_user)


@router.put("/me", response_model=GoalResponse)
def save_my_goal(
    data: GoalUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Lưu mục tiêu GPA tốt nghiệp"""
    try:
        return goal_crud.save_goal(db, current_user, data)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_my_goal(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Xóa mục tiêu GPA đã lưu"""
    goal_crud.delete_goal(db, current_user)


@router.put("/me/courses/{course_code}", response_model=GoalResponse)
def save_my_planned_course(
    course_code: str,
    data: PlannedGradeUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Lưu điểm dự kiến của một môn còn lại"""
    try:
        goal = goal_crud.save_planned_course(
            db, current_user, course_code, data.letter_grade
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    if not goal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy môn học trong danh sách còn lại",
        )
    return goal


@router.delete(
    "/me/courses/{course_code}", status_code=status.HTTP_204_NO_CONTENT
)
def delete_my_planned_course(
    course_code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Bỏ chọn môn tự chọn hoặc xóa điểm dự kiến đã lưu"""
    if not goal_crud.delete_planned_course(db, current_user.id, course_code):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Môn học này chưa có điểm dự kiến",
        )
