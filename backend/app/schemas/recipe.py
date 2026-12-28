from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.category import CategoryOut

ServeType = Literal["soft_serve", "scoop", "both"]


class IngredientInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=100)
    quantity: str | None = Field(default=None, max_length=30)
    unit: str | None = Field(default=None, max_length=30)


class IngredientOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    name: str
    quantity: str | None
    unit: str | None


class StepInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    instruction: str = Field(min_length=1, max_length=2000)


class StepOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    instruction: str


class RecipeInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=5000)
    category_id: int = Field(gt=0)
    prep_time_min: int = Field(default=0, ge=0, le=10080)
    cook_time_min: int = Field(default=0, ge=0, le=10080)
    servings: int = Field(default=1, ge=1, le=100)
    serve_type: ServeType | None = None
    ingredients: list[IngredientInput] = Field(min_length=1, max_length=100)
    steps: list[StepInput] = Field(min_length=1, max_length=100)


class ImageOut(BaseModel):
    id: int
    url: str
    is_main: bool


class RecipeSummary(BaseModel):
    id: int
    title: str
    category: CategoryOut
    owner_username: str
    main_image_url: str | None
    prep_time_min: int
    cook_time_min: int
    servings: int
    serve_type: ServeType | None
    created_at: datetime


class RecipeDetail(BaseModel):
    id: int
    title: str
    description: str | None
    category: CategoryOut
    owner_id: int
    owner_username: str
    prep_time_min: int
    cook_time_min: int
    servings: int
    serve_type: ServeType | None
    ingredients: list[IngredientOut]
    steps: list[StepOut]
    images: list[ImageOut]
    created_at: datetime
    updated_at: datetime
