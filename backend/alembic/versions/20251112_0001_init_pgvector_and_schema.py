"""0001: init pgvector and schema

Revision ID: 20251112_0001
Revises: 
Create Date: 2025-11-12 00:00:00

"""
from alembic import op
import sqlalchemy as sa
from pgvector.sqlalchemy import Vector


revision = '20251112_0001'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # pgvector
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")

    # users
    op.create_table(
        'users',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('email', sa.Text(), nullable=False, unique=True),
        sa.Column('created_at', sa.TIMESTAMP(timezone=True), server_default=sa.text('now()')),
    )

    # documents
    op.create_table(
        'documents',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('user_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id')),
        sa.Column('filename', sa.Text(), nullable=False),
        sa.Column('mime_type', sa.Text()),
        sa.Column('bytes', sa.Integer()),
        sa.Column('storage_key', sa.Text(), nullable=False),
        sa.Column('page_count', sa.Integer()),
        sa.Column('status', sa.Text(), nullable=False, server_default='pending'),
        sa.Column('created_at', sa.TIMESTAMP(timezone=True), server_default=sa.text('now()')),
    )

    # pages
    op.create_table(
        'pages',
        sa.Column('id', sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column('document_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('documents.id', ondelete='CASCADE')),
        sa.Column('page_number', sa.Integer(), nullable=False),
        sa.Column('text', sa.Text()),
        sa.Column('ocr', sa.Boolean(), server_default=sa.text('false')),
    )

    # chunks
    op.create_table(
        'chunks',
        sa.Column('id', sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column('document_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('documents.id', ondelete='CASCADE')),
        sa.Column('page_id', sa.BigInteger(), sa.ForeignKey('pages.id', ondelete='CASCADE')),
        sa.Column('chunk_index', sa.Integer()),
        sa.Column('text', sa.Text(), nullable=False),
        sa.Column('token_count', sa.Integer()),
        sa.Column('bbox', sa.dialects.postgresql.JSONB()),
        sa.Column('section_path', sa.Text()),
        sa.Column('embedding', Vector(1024)),
    )

    # indexes
    op.execute("CREATE INDEX IF NOT EXISTS ix_chunks_embedding_ivfflat ON chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100)")
    op.create_index('ix_chunks_document_id', 'chunks', ['document_id'])
    op.create_index('ix_pages_document_page', 'pages', ['document_id', 'page_number'])

    # tags
    op.create_table(
        'tags',
        sa.Column('id', sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column('user_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id')),
        sa.Column('name', sa.Text(), nullable=False),
    )

    # document_tags
    op.create_table(
        'document_tags',
        sa.Column('document_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('documents.id', ondelete='CASCADE')),
        sa.Column('tag_id', sa.BigInteger(), sa.ForeignKey('tags.id', ondelete='CASCADE')),
        sa.PrimaryKeyConstraint('document_id', 'tag_id'),
    )

    # chats
    op.create_table(
        'chats',
        sa.Column('id', sa.dialects.postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('user_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id')),
        sa.Column('title', sa.Text()),
        sa.Column('created_at', sa.TIMESTAMP(timezone=True), server_default=sa.text('now()')),
    )

    # messages
    op.create_table(
        'messages',
        sa.Column('id', sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column('chat_id', sa.dialects.postgresql.UUID(as_uuid=True), sa.ForeignKey('chats.id', ondelete='CASCADE')),
        sa.Column('role', sa.Text(), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('context', sa.dialects.postgresql.JSONB()),
        sa.Column('created_at', sa.TIMESTAMP(timezone=True), server_default=sa.text('now()')),
    )


def downgrade() -> None:
    op.drop_table('messages')
    op.drop_table('chats')
    op.drop_table('document_tags')
    op.drop_table('tags')
    op.drop_index('ix_pages_document_page', table_name='pages')
    op.drop_index('ix_chunks_document_id', table_name='chunks')
    op.execute("DROP INDEX IF EXISTS ix_chunks_embedding_ivfflat")
    op.drop_table('chunks')
    op.drop_table('pages')
    op.drop_table('documents')
    op.drop_table('users')
