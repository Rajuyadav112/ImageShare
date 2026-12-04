import importlib.util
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
if database_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(
    database_url,
    echo=False,
    pool_pre_ping=True,
    connect_args=connect_args,
)


def init_db():
    # Ensure all models are imported before creating tables
    from app.models.user import User  # noqa: F401
    from app.models.image import Image  # noqa: F401
    from app.models.billing import BillingTransaction, UpgradeRequest  # noqa: F401
    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session
