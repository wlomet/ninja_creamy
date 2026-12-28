"""drop recipe prep and cook time

Revision ID: b4e7d2a19c6f
Revises: 7c2e9b41d0a5
Create Date: 2026-12-29 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b4e7d2a19c6f'
down_revision: Union[str, Sequence[str], None] = '7c2e9b41d0a5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.drop_column('recipes', 'prep_time_min')
    op.drop_column('recipes', 'cook_time_min')


def downgrade() -> None:
    """Downgrade schema."""
    op.add_column('recipes', sa.Column('prep_time_min', sa.Integer(), server_default='0', nullable=False))
    op.add_column('recipes', sa.Column('cook_time_min', sa.Integer(), server_default='0', nullable=False))
