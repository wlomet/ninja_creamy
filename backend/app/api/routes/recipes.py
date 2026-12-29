from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import CurrentUser, DbSession, OwnedRecipe
from app.api.serializers import to_detail, to_summary
from app.models import Category, Recipe, RecipeIngredient, RecipeStep
from app.schemas.common import Page
from app.schemas.recipe import RecipeDetail, RecipeInput, RecipeSummary
from app.services.storage import delete_files
from app.services.units import normalize_ingredient

router = APIRouter(prefix="/recipes", tags=["recipes"])


def escape_like(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def load_recipe(db: Session, recipe_id: int) -> Recipe | None:
    query = (
        select(Recipe)
        .where(Recipe.id == recipe_id)
        .options(
            selectinload(Recipe.owner),
            selectinload(Recipe.category),
            selectinload(Recipe.ingredients),
            selectinload(Recipe.steps),
            selectinload(Recipe.images),
        )
        .execution_options(populate_existing=True)
    )
    return db.scalar(query)


def ensure_category_exists(db: Session, category_id: int) -> None:
    if db.get(Category, category_id) is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Catégorie inconnue.")


def apply_payload(recipe: Recipe, payload: RecipeInput) -> None:
    recipe.title = payload.title
    recipe.description = payload.description
    recipe.category_id = payload.category_id
    recipe.servings = payload.servings
    recipe.serve_type = payload.serve_type
    ingredients = []
    for index, item in enumerate(payload.ingredients):
        quantity, unit = normalize_ingredient(item.kind, item.quantity, item.unit)
        ingredients.append(
            RecipeIngredient(position=index, name=item.name, kind=item.kind, quantity=quantity, unit=unit)
        )
    recipe.ingredients = ingredients
    recipe.steps = [RecipeStep(position=index, instruction=step.instruction) for index, step in enumerate(payload.steps)]


@router.get("", response_model=Page[RecipeSummary])
def list_recipes(
    db: DbSession,
    search: Annotated[str | None, Query(max_length=100)] = None,
    category_id: int | None = None,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50)] = 12,
) -> Page[RecipeSummary]:
    filters = []
    if search and search.strip():
        filters.append(Recipe.title.ilike(f"%{escape_like(search.strip())}%"))
    if category_id is not None:
        filters.append(Recipe.category_id == category_id)

    total = db.scalar(select(func.count(Recipe.id)).where(*filters)) or 0
    query = (
        select(Recipe)
        .where(*filters)
        .options(selectinload(Recipe.owner), selectinload(Recipe.category), selectinload(Recipe.images))
        .order_by(Recipe.created_at.desc(), Recipe.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    recipes = db.scalars(query).all()
    return Page[RecipeSummary](
        items=[to_summary(recipe) for recipe in recipes],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post("", status_code=status.HTTP_201_CREATED, response_model=RecipeDetail)
def create_recipe(payload: RecipeInput, user: CurrentUser, db: DbSession) -> RecipeDetail:
    ensure_category_exists(db, payload.category_id)
    recipe = Recipe(owner_id=user.id)
    apply_payload(recipe, payload)
    db.add(recipe)
    db.commit()
    return to_detail(load_recipe(db, recipe.id))


@router.get("/{recipe_id}", response_model=RecipeDetail)
def get_recipe(recipe_id: int, db: DbSession) -> RecipeDetail:
    recipe = load_recipe(db, recipe_id)
    if recipe is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recette introuvable.")
    return to_detail(recipe)


@router.put("/{recipe_id}", response_model=RecipeDetail)
def update_recipe(payload: RecipeInput, recipe: OwnedRecipe, db: DbSession) -> RecipeDetail:
    ensure_category_exists(db, payload.category_id)
    apply_payload(recipe, payload)
    db.commit()
    return to_detail(load_recipe(db, recipe.id))


@router.delete("/{recipe_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_recipe(recipe: OwnedRecipe, db: DbSession) -> None:
    filenames = [image.filename for image in recipe.images]
    db.delete(recipe)
    db.commit()
    delete_files(filenames)
