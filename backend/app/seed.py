from sqlalchemy import select

from app.db.database import SessionLocal
from app.models import Category

DEFAULT_CATEGORIES = ["Glace", "Gelato", "Frozen yogurt", "Sorbet", "Granité", "Semifreddo"]


def seed_categories() -> None:
    with SessionLocal() as db:
        existing = set(db.scalars(select(Category.name)).all())
        db.add_all(Category(name=name) for name in DEFAULT_CATEGORIES if name not in existing)
        db.commit()


if __name__ == "__main__":
    seed_categories()
