from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from packages.core.config import settings
from packages.core.logging import get_logger
from packages.core.security import hash_password
from packages.db.models import Base, Role, Tenant, User

logger = get_logger("db.session")


def create_db_engine():
    """Create SQLAlchemy engine with automatic fallback from PostgreSQL to SQLite."""
    # Attempt SQLite first if configured or if PostgreSQL is unreachable
    url = settings.DATABASE_URL
    connect_args = {}
    if url.startswith("sqlite"):
        connect_args["check_same_thread"] = False

    try:
        engine = create_engine(url, connect_args=connect_args, echo=False)
        # Test connection
        with engine.connect():
            pass
        logger.info("database_connected", url=url)
        return engine
    except Exception as e:
        logger.warning("postgres_connection_failed_fallback_sqlite", error=str(e))
        sqlite_url = "sqlite:///./insureiq.db"
        return create_engine(sqlite_url, connect_args={"check_same_thread": False}, echo=False)


engine = create_db_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    """Dependency injection session generator for FastAPI and service layers."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """Create tables and seed initial tenant, role, and persona accounts."""
    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        # 1. Seed Roles
        roles_data = [
            ("admin", "Platform & Tenant Administrator"),
            ("broker", "Senior Insurance Broker"),
            ("account_manager", "Commercial Account Manager"),
            ("placement_specialist", "Underwriting Placement Specialist"),
            ("compliance_reviewer", "Compliance & Audit Officer"),
        ]
        for role_id, desc in roles_data:
            if not db.query(Role).filter(Role.id == role_id).first():
                db.add(Role(id=role_id, description=desc))

        # 2. Seed Synthetic Tenants
        tenants_data = [
            ("tenant-1", "Apex Risk Advisors LLC"),
            ("tenant-2", "Summit Commercial Brokerage"),
        ]
        for t_id, t_name in tenants_data:
            if not db.query(Tenant).filter(Tenant.id == t_id).first():
                db.add(Tenant(id=t_id, name=t_name))

        db.flush()

        # 3. Seed Personas (Section 4)
        users_data = [
            ("u-admin-1", "tenant-1", "admin@insureiq.local", "Admin Demo", "admin"),
            ("u-priya-1", "tenant-1", "priya@insureiq.local", "Priya Sharma", "account_manager"),
            ("u-raj-1", "tenant-1", "raj@insureiq.local", "Raj Patel", "broker"),
            ("u-sam-1", "tenant-1", "sam@insureiq.local", "Sam Miller", "placement_specialist"),
            ("u-dana-1", "tenant-1", "dana@insureiq.local", "Dana Vance", "compliance_reviewer"),
            (
                "u-priya-2",
                "tenant-2",
                "priya2@insureiq.local",
                "Priya (Tenant 2)",
                "account_manager",
            ),
            ("u-raj-2", "tenant-2", "raj2@insureiq.local", "Raj (Tenant 2)", "broker"),
        ]

        default_hashed_pw = hash_password("demo1234")
        for u_id, t_id, email, full_name, role_id in users_data:
            if not db.query(User).filter(User.email == email).first():
                db.add(
                    User(
                        id=u_id,
                        tenant_id=t_id,
                        email=email,
                        hashed_password=default_hashed_pw,
                        full_name=full_name,
                        role_id=role_id,
                    )
                )

        db.commit()

        # 4. Seed Token Metrics Pricing Catalog
        from packages.db.repositories.llm_usage_repo import LLMUsageRepository
        usage_repo = LLMUsageRepository(db)
        usage_repo.seed_default_pricing()

        logger.info("database_initialized_and_seeded")
