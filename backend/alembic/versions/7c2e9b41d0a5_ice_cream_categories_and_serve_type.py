"""ice cream categories and serve type

Revision ID: 7c2e9b41d0a5
Revises: 56847c58aec0
Create Date: 2026-12-29 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7c2e9b41d0a5'
down_revision: Union[str, Sequence[str], None] = '56847c58aec0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

ICE_CREAM_CATEGORIES = ["Glace", "Gelato", "Frozen yogurt", "Sorbet", "Granité", "Semifreddo"]
LEGACY_CATEGORIES = ["Entrée", "Plat principal", "Dessert", "Boisson", "Apéritif"]


def _categories_table() -> sa.TableClause:
    return sa.table("categories", sa.column("id", sa.Integer), sa.column("name", sa.String(length=60)))


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("recipes", sa.Column("serve_type", sa.String(length=20), nullable=True))
    categories = _categories_table()
    op.bulk_insert(categories, [{"name": name} for name in ICE_CREAM_CATEGORIES])
    op.execute(categories.delete().where(categories.c.name.in_(LEGACY_CATEGORIES)))


def downgrade() -> None:
    """Downgrade schema."""
    categories = _categories_table()
    op.execute(categories.delete().where(categories.c.name.in_(ICE_CREAM_CATEGORIES)))
    op.bulk_insert(categories, [{"name": name} for name in LEGACY_CATEGORIES])
    op.drop_column("recipes", "serve_type")
