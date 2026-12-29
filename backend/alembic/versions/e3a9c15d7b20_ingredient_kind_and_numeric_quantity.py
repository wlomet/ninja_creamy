"""ingredient kind and numeric quantity

Revision ID: e3a9c15d7b20
Revises: b4e7d2a19c6f
Create Date: 2026-12-29 14:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e3a9c15d7b20'
down_revision: Union[str, Sequence[str], None] = 'b4e7d2a19c6f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('recipe_ingredients', sa.Column('kind', sa.String(length=10), server_default='other', nullable=False))
    op.drop_column('recipe_ingredients', 'quantity')
    op.add_column('recipe_ingredients', sa.Column('quantity', sa.Numeric(precision=10, scale=6), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('recipe_ingredients', 'quantity')
    op.add_column('recipe_ingredients', sa.Column('quantity', sa.String(length=30), nullable=True))
    op.drop_column('recipe_ingredients', 'kind')
