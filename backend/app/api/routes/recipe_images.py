from fastapi import APIRouter, HTTPException, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError

from app.api.deps import DbSession, OwnedRecipe
from app.api.serializers import to_image_out
from app.models import RecipeImage
from app.schemas.recipe import ImageOut
from app.services import storage

router = APIRouter(prefix="/recipes/{recipe_id}/images", tags=["recipe images"])


@router.post("", status_code=status.HTTP_201_CREATED, response_model=ImageOut)
def upload_image(recipe: OwnedRecipe, file: UploadFile, db: DbSession) -> ImageOut:
    image_count = db.scalar(select(func.count(RecipeImage.id)).where(RecipeImage.recipe_id == recipe.id)) or 0
    if image_count >= storage.MAX_IMAGES_PER_RECIPE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Une recette ne peut pas dépasser {storage.MAX_IMAGES_PER_RECIPE} images.",
        )
    last_position = db.scalar(select(func.max(RecipeImage.position)).where(RecipeImage.recipe_id == recipe.id))
    filename = storage.save_image(file)
    image = RecipeImage(
        recipe_id=recipe.id,
        filename=filename,
        position=0 if last_position is None else last_position + 1,
        is_main=image_count == 0,
    )
    db.add(image)
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        storage.delete_files([filename])
        raise
    db.refresh(image)
    return to_image_out(image)


@router.patch("/{image_id}", response_model=ImageOut)
def set_main_image(image_id: int, recipe: OwnedRecipe, db: DbSession) -> ImageOut:
    images = db.scalars(select(RecipeImage).where(RecipeImage.recipe_id == recipe.id)).all()
    target = next((image for image in images if image.id == image_id), None)
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Image introuvable.")
    for image in images:
        image.is_main = image.id == image_id
    db.commit()
    return to_image_out(target)


@router.delete("/{image_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_image(image_id: int, recipe: OwnedRecipe, db: DbSession) -> None:
    image = db.scalar(select(RecipeImage).where(RecipeImage.id == image_id, RecipeImage.recipe_id == recipe.id))
    if image is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Image introuvable.")
    filename = image.filename
    was_main = image.is_main
    db.delete(image)
    if was_main:
        next_image = db.scalar(
            select(RecipeImage)
            .where(RecipeImage.recipe_id == recipe.id, RecipeImage.id != image_id)
            .order_by(RecipeImage.position, RecipeImage.id)
            .limit(1)
        )
        if next_image is not None:
            next_image.is_main = True
    db.commit()
    storage.delete_files([filename])
