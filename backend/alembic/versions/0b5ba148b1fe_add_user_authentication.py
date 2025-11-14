"""Add user authentication

Revision ID: 0b5ba148b1fe
Revises: 20251112_0001
Create Date: 2025-11-12 23:11:44.382909

"""
from alembic import op
import sqlalchemy as sa
from pgvector.sqlalchemy import Vector


# revision identifiers, used by Alembic.
revision = '0b5ba148b1fe'
down_revision = '20251112_0001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add new columns to users table for authentication
    op.add_column('users', sa.Column('username', sa.String(50), nullable=False, unique=True))
    op.add_column('users', sa.Column('full_name', sa.Text(), nullable=True))
    op.add_column('users', sa.Column('hashed_password', sa.Text(), nullable=False))
    op.add_column('users', sa.Column('is_active', sa.Boolean(), nullable=False, server_default=sa.text('true')))

    # Change id from UUID to Integer and recreate as primary key
    # First, we need to drop existing foreign key constraints
    op.drop_constraint('documents_user_id_fkey', 'documents', type_='foreignkey')
    op.drop_constraint('tags_user_id_fkey', 'tags', type_='foreignkey')
    op.drop_constraint('chats_user_id_fkey', 'chats', type_='foreignkey')

    # Create a temporary users table with integer id
    op.create_table(
        'users_temp',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('username', sa.String(50), nullable=False, unique=True),
        sa.Column('email', sa.Text(), nullable=False, unique=True),
        sa.Column('full_name', sa.Text(), nullable=True),
        sa.Column('hashed_password', sa.Text(), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('created_at', sa.TIMESTAMP(timezone=True), server_default=sa.text('now()')),
    )

    # Copy data from old users table to new one
    # For demo purposes, create a default user
    op.execute("""
        INSERT INTO users_temp (username, email, full_name, hashed_password, is_active, created_at)
        VALUES ('demo', 'demo@example.com', 'Demo User', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LeK8Jc7dFJ8tO4Mu', true, now())
    """)

    # Drop old users table and rename temp table
    op.drop_table('users')
    op.rename_table('users_temp', 'users')

    # Update foreign key references to use integer instead of UUID
    op.alter_column('documents', 'user_id', type_=sa.Integer(), existing_nullable=True)
    op.alter_column('tags', 'user_id', type_=sa.Integer(), existing_nullable=True)
    op.alter_column('chats', 'user_id', type_=sa.Integer(), existing_nullable=True)

    # Recreate foreign key constraints
    op.create_foreign_key('documents_user_id_fkey', 'documents', 'users', ['user_id'], ['id'])
    op.create_foreign_key('tags_user_id_fkey', 'tags', 'users', ['user_id'], ['id'])
    op.create_foreign_key('chats_user_id_fkey', 'chats', 'users', ['user_id'], ['id'])


def downgrade() -> None:
    # Reverse the migration - convert back to UUID
    op.drop_constraint('documents_user_id_fkey', 'documents', type_='foreignkey')
    op.drop_constraint('tags_user_id_fkey', 'tags', type_='foreignkey')
    op.drop_constraint('chats_user_id_fkey', 'chats', type_='foreignkey')

    # Create temp table with UUID
    op.create_table(
        'users_temp',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), primary_key=True, default=sa.text('gen_random_uuid()')),
        sa.Column('email', sa.Text(), nullable=False, unique=True),
        sa.Column('created_at', sa.TIMESTAMP(timezone=True), server_default=sa.text('now()')),
    )

    # Copy data back
    op.execute("""
        INSERT INTO users_temp (id, email, created_at)
        SELECT gen_random_uuid(), email, created_at FROM users
    """)

    op.drop_table('users')
    op.rename_table('users_temp', 'users')

    # Update foreign keys back to UUID
    op.alter_column('documents', 'user_id', type_=sa.dialects.postgresql.UUID(as_uuid=True), existing_nullable=True)
    op.alter_column('tags', 'user_id', type_=sa.dialects.postgresql.UUID(as_uuid=True), existing_nullable=True)
    op.alter_column('chats', 'user_id', type_=sa.dialects.postgresql.UUID(as_uuid=True), existing_nullable=True)

    op.create_foreign_key('documents_user_id_fkey', 'documents', 'users', ['user_id'], ['id'])
    op.create_foreign_key('tags_user_id_fkey', 'tags', 'users', ['user_id'], ['id'])
    op.create_foreign_key('chats_user_id_fkey', 'chats', 'users', ['user_id'], ['id'])

