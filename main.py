

from fastapi import FastAPI, HTTPException, status, Depends
from sqlalchemy import select, or_
from sqlalchemy.orm import Session 

import models
import auth
import borrow_requests
from auth import require_admin
from database import Base, engine, get_db
from schemas import Book, BookCreate, BookUpdate
from fastapi.middleware.cors import CORSMiddleware

Base.metadata.create_all(engine)

app = FastAPI(title="Library API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(borrow_requests.router)

def find_book(db: Session, book_id: int):
    book = db.get(models.Book, book_id)
    if book is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
    return book

# --public --
@app.get("/books", response_model=list[Book])
def list_books(
    q: str | None = None,
    author: str | None = None,
    db: Session = Depends(get_db),
):
    query = select(models.Book)

    if q and q.strip():
        pattern = f"%{q.strip()}%"         
        query = query.where(
            or_(models.Book.title.ilike(pattern), models.Book.author.ilike(pattern))
        )
    if author is not None:
        query = query.where(models.Book.author.ilike(author))

    return db.scalars(query.order_by(models.Book.title)).all()


@app.get("/books/{book_id}", response_model=Book)
def get_book(book_id: int, db: Session = Depends(get_db)):
    return find_book(db, book_id)

# -- admin only --

@app.post("/books", response_model=Book, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin)])
def create_book(book_create: BookCreate, db: Session = Depends(get_db)):
    book = models.Book(**book_create.model_dump())
    db.add(book)
    db.commit()
    db.refresh(book)
    return book

@app.patch("/books/{book_id}", response_model=Book, dependencies=[Depends(require_admin)])
def update_book(book_id: int, book_update: BookUpdate, db: Session = Depends(get_db)):
    book = find_book(db, book_id)
    for key, value in book_update.model_dump(exclude_unset=True).items():
        setattr(book, key, value)
    db.commit()
    db.refresh(book)
    return book

@app.delete("/books/{book_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_admin)])
def delete_book(book_id: int, db: Session = Depends(get_db)):
    book = find_book(db, book_id)

    has_requests = db.scalar(
        select(models.BorrowRequest.id).where(models.BorrowRequest.book_id == book_id).limit(1)
    )
    if has_requests is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This book has borrow requests, so it can't be deleted",
        )

    db.delete(book)
    db.commit()