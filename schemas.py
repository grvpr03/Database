from pydantic import BaseModel, ConfigDict, Field


class BookBase(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=100)
    author: str = Field(min_length=1, max_length=100)
    copies: int = Field(ge=0)

class BookCreate(BookBase):
    pass

class BookUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str | None = Field(default=None, min_length=1, max_length=100)
    author: str | None = Field(default=None, min_length=1, max_length=100)
    copies: int | None = Field(default=None, ge=0)

class Book(BookBase):
    model_config = ConfigDict(from_attributes=True)
    id: int

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
    name: str
    role: str

class Token(BaseModel):
    access_token: str
    token_type: str

class BorrowRequestCreate(BaseModel):
    book_id: int


class BorrowRequestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    book_id: int
    status: str