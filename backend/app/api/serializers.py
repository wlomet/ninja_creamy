from app.models import Comment, Recipe, RecipeImage
from app.schemas.category import CategoryOut
from app.schemas.comment import CommentOut
from app.schemas.recipe import ImageOut, IngredientOut, RecipeDetail, RecipeSummary, StepOut


def image_url(image: RecipeImage) -> str:
    return f"/uploads/{image.filename}"


def to_image_out(image: RecipeImage) -> ImageOut:
    return ImageOut(id=image.id, url=image_url(image), is_main=image.is_main)


def to_summary(recipe: Recipe) -> RecipeSummary:
    main_image = next((image for image in recipe.images if image.is_main), None)
    return RecipeSummary(
        id=recipe.id,
        title=recipe.title,
        category=CategoryOut.model_validate(recipe.category),
        owner_username=recipe.owner.username,
        main_image_url=image_url(main_image) if main_image else None,
        prep_time_min=recipe.prep_time_min,
        cook_time_min=recipe.cook_time_min,
        servings=recipe.servings,
        serve_type=recipe.serve_type,
        created_at=recipe.created_at,
    )


def to_detail(recipe: Recipe) -> RecipeDetail:
    return RecipeDetail(
        id=recipe.id,
        title=recipe.title,
        description=recipe.description,
        category=CategoryOut.model_validate(recipe.category),
        owner_id=recipe.owner_id,
        owner_username=recipe.owner.username,
        prep_time_min=recipe.prep_time_min,
        cook_time_min=recipe.cook_time_min,
        servings=recipe.servings,
        serve_type=recipe.serve_type,
        ingredients=[IngredientOut.model_validate(item) for item in recipe.ingredients],
        steps=[StepOut.model_validate(step) for step in recipe.steps],
        images=[to_image_out(image) for image in recipe.images],
        created_at=recipe.created_at,
        updated_at=recipe.updated_at,
    )


def to_comment(comment: Comment) -> CommentOut:
    return CommentOut(
        id=comment.id,
        content=comment.content,
        author_id=comment.author_id,
        author_username=comment.author.username,
        created_at=comment.created_at,
    )
