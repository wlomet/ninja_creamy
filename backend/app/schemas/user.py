from datetime import datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field


def check_password_size(value: str) -> str:
    if len(value.encode("utf-8")) > 72:
        raise ValueError("Le mot de passe ne doit pas dépasser 72 octets.")
    return value


def lowercase_email(value: str) -> str:
    return value.lower()


EmailAddress = Annotated[EmailStr, AfterValidator(lowercase_email)]
Password = Annotated[str, AfterValidator(check_password_size)]


class UserCreate(BaseModel):
    email: EmailAddress
    username: str = Field(min_length=3, max_length=50)
    password: Annotated[Password, Field(min_length=8, max_length=72)]


class LoginRequest(BaseModel):
    email: EmailAddress
    password: Password = Field(min_length=1, max_length=200)


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    username: str
    created_at: datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
