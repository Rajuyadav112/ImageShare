import importlib.util
from sqlalchemy import text
from sqlmodel import create_engine, Session, SQLModel
from app.core.config import settings


def _normalize_db_url(url: str) -> str:
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql://", 1)

    # Pick the best available PostgreSQL driver cleanly for SQLAlchemy 2.x
    if url.startswith("postgresql://"):
        if importlib.util.find_spec("psycopg") is not None:
            url = url.replace("postgresql://", "postgresql+psycopg://", 1)
        elif importlib.util.find_spec("psycopg2") is not None:
            url = url.replace("postgresql://", "postgresql+psycopg2://", 1)
        elif importlib.util.find_spec("pg8000") is not None:
            url = url.replace("postgresql://", "postgresql+pg8000://", 1)

    return url


database_url = _normalize_db_url(settings.DATABASE_URL)

connect_args = {}
engine_kwargs = {
    "echo": False,
    "pool_pre_ping": True,
}
if database_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}
else:
    # Keep warm pooled Postgres connections to avoid repeated TLS handshakes on every request
    engine_kwargs["pool_size"] = 5
    engine_kwargs["max_overflow"] = 10
    engine_kwargs["pool_recycle"] = 240

engine = create_engine(
    database_url,
    connect_args=connect_args,
    **engine_kwargs,
)


def _run_safe_migrations():
    """Idempotent additive column migrations so live Supabase Postgres never crashes on new fields."""
    with engine.begin() as conn:
        if database_url.startswith("sqlite"):
            img_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(image)")).fetchall()}
            if "folder_id" not in img_cols:
                conn.execute(text("ALTER TABLE image ADD COLUMN folder_id VARCHAR"))
            user_cols = {row[1] for row in conn.execute(text('PRAGMA table_info("user")')).fetchall()}
            if "extra_storage_bytes" not in user_cols:
                conn.execute(text('ALTER TABLE "user" ADD COLUMN extra_storage_bytes BIGINT NOT NULL DEFAULT 0'))
        else:
            conn.execute(text("ALTER TABLE image ADD COLUMN IF NOT EXISTS folder_id VARCHAR"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_image_folder_id ON image (folder_id)"))
            conn.execute(text('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS extra_storage_bytes BIGINT NOT NULL DEFAULT 0'))


def init_db():
    # Ensure all models are imported before creating tables
    from app.models.user import User  # noqa: F401
    from app.models.image import Image, Folder  # noqa: F401
    from app.models.billing import BillingTransaction, UpgradeRequest  # noqa: F401
    SQLModel.metadata.create_all(engine)
    _run_safe_migrations()


def get_session():
    with Session(engine) as session:
        yield session
