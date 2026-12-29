from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.schemas.category import CategoryOut
from app.services.units import UNIT_FACTORS

ServeType = Literal["soft_serve", "scoop", "both"]
IngredientKind = Literal["weight", "liquid", "other"]


class IngredientInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=100)
    kind: IngredientKind = "other"
    quantity: Decimal | None = Field(default=None, gt=0, le=9999)
    unit: str | None = Field(default=None, max_length=30)

    @model_validator(mode="after")
    def check_unit_matches_kind(self) -> "IngredientInput":
        if self.kind == "other":
            return self
        if self.quantity is None:
            raise ValueError("Une quantité est requise pour un poids ou un liquide.")
        if self.unit not in UNIT_FACTORS[self.kind]:
            raise ValueError("Unité incompatible avec le type d'ingrédient.")
        return self


class IngredientOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    name: str
    kind: IngredientKind
    quantity: float | None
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
    servings: int
    serve_type: ServeType | None
    ingredients: list[IngredientOut]
    steps: list[StepOut]
    images: list[ImageOut]
    created_at: datetime
    updated_at: datetime
