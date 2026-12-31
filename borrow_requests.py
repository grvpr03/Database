from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

import models
from auth import get_current_user, require_admin
from database import get_db
from schemas import BorrowRequestCreate, BorrowRequestOut,RequestHistoryOut

router = APIRouter(prefix="/requests", tags=["requests"])


def find_request(db: Session, request_id: int) -> models.BorrowRequest:
    borrow_request = db.get(models.BorrowRequest, request_id)
    if borrow_request is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Request not found")
    return borrow_request

def require_status(borrow_request: models.BorrowRequest, expected: str, action: str) -> None:
    if borrow_request.status != expected:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot {action} a request that is '{borrow_request.status}' "
                   f"(must be '{expected}')",
        )

def change_status(
    db: Session,
    borrow_request: models.BorrowRequest,
    new_status: str,
    user: models.User,
) -> None:
    db.add(
        models.RequestHistory(
            request_id=borrow_request.id,
            from_status=borrow_request.status,
            to_status=new_status,
            changed_by=user.id,
        )
    )
    borrow_request.status = new_status


@router.post("", response_model=BorrowRequestOut, status_code=status.HTTP_201_CREATED)
def create_request(
    data: BorrowRequestCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    book = db.get(models.Book, data.book_id)
    if book is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")

    book = db.get(models.Book, data.book_id)
    if book is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")

    existing = db.scalar(
        select(models.BorrowRequest).where(
            models.BorrowRequest.user_id == current_user.id,
            models.BorrowRequest.book_id == book.id,
            models.BorrowRequest.status == "pending",
        )
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"You already have a pending request (id {existing.id}) for this book",
        )

    borrow_request = models.BorrowRequest(
        user_id=current_user.id,
        book_id=book.id,
        status="pending",
    )
    db.add(borrow_request)
    db.flush()
    

    db.add(models.RequestHistory(
        request_id=borrow_request.id,
        from_status=None,
        to_status="pending",
        changed_by=current_user.id,
    ))


    db.commit()
    db.refresh(borrow_request)
    return borrow_request

@router.get("", response_model=list[BorrowRequestOut])
def list_requests(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = select(models.BorrowRequest).options(
        selectinload(models.BorrowRequest.user),
        selectinload(models.BorrowRequest.book)
    )

    if current_user.role != "admin":
        query = query.where(models.BorrowRequest.user_id == current_user.id)

    return db.scalars(query.order_by(models.BorrowRequest.id)).all()

@router.get("/history", response_model=list[RequestHistoryOut])
def list_history(
    request_id: int | None = None,
    changed_by: int | None = None,
    status_filter: str | None = Query(default=None, alias="status"),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
): 
    query = select(models.RequestHistory)

    if current_user.role != "admin":
        query = query.join(
            models.BorrowRequest,
            models.RequestHistory.request_id == models.BorrowRequest.id,
        ).where(models.BorrowRequest.user_id == current_user.id)

    if request_id is not None:
        query = query.where(models.RequestHistory.request_id == request_id)
    if changed_by is not None:
        query = query.where(models.RequestHistory.changed_by == changed_by)
    if status_filter is not None:
        query = query.where(models.RequestHistory.to_status == status_filter)

    return db.scalars(query.order_by(models.RequestHistory.id)).all()


# --Admin only--
@router.post("/{request_id}/approve", response_model=BorrowRequestOut)
def approve_request(
    request_id: int,
    admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    borrow_request = find_request(db, request_id)
    require_status(borrow_request, "pending", "approve")

    book = db.get(models.Book, borrow_request.book_id)
    if book.copies <= 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="No copies available to approve this request",
        )

    book.copies -= 1
    change_status(db, borrow_request, "approved", admin)
    db.commit()
    db.refresh(borrow_request)
    return borrow_request


@router.post("/{request_id}/reject", response_model=BorrowRequestOut)
def reject_request(
    request_id: int,
    admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    borrow_request = find_request(db, request_id)
    require_status(borrow_request, "pending", "reject")

    change_status(db, borrow_request, "rejected", admin)
    db.commit()
    db.refresh(borrow_request)
    return borrow_request


@router.post("/{request_id}/return", response_model=BorrowRequestOut)
def return_request(
    request_id: int,
    admin: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    borrow_request = find_request(db, request_id)
    require_status(borrow_request, "approved", "return")

    book = db.get(models.Book, borrow_request.book_id)
    book.copies += 1

    change_status(db, borrow_request, "returned", admin)
    db.commit()
    db.refresh(borrow_request)
    return borrow_request