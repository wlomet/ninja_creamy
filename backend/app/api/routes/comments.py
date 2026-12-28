from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.api.deps import CurrentUser, DbSession, get_recipe_or_404
from app.api.serializers import to_comment
from app.models import Comment
from app.schemas.comment import CommentCreate, CommentOut

router = APIRouter(tags=["comments"])


@router.get("/recipes/{recipe_id}/comments", response_model=list[CommentOut])
def list_comments(recipe_id: int, db: DbSession) -> list[CommentOut]:
    get_recipe_or_404(db, recipe_id)
    query = (
        select(Comment)
        .where(Comment.recipe_id == recipe_id)
        .options(selectinload(Comment.author))
        .order_by(Comment.created_at, Comment.id)
    )
    return [to_comment(comment) for comment in db.scalars(query).all()]


@router.post("/recipes/{recipe_id}/comments", status_code=status.HTTP_201_CREATED, response_model=CommentOut)
def create_comment(recipe_id: int, payload: CommentCreate, user: CurrentUser, db: DbSession) -> CommentOut:
    get_recipe_or_404(db, recipe_id)
    comment = Comment(recipe_id=recipe_id, author_id=user.id, content=payload.content)
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return to_comment(comment)


@router.delete("/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_comment(comment_id: int, user: CurrentUser, db: DbSession) -> None:
    comment = db.get(Comment, comment_id)
    if comment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Commentaire introuvable.")
    if comment.author_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Vous ne pouvez supprimer que vos propres commentaires.")
    db.delete(comment)
    db.commit()
