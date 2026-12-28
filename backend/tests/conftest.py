from collections.abc import Iterator
from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.db.base import Base
from app.db.database import get_db
from app.main import app
from app.models import Category
from app.services import storage

TEST_DATABASE_URL = get_settings().test_database_url
if TEST_DATABASE_URL is None:
    raise RuntimeError("TEST_DATABASE_URL must be set in backend/.env")

engine = create_engine(TEST_DATABASE_URL, pool_pre_ping=True)
TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


@pytest.fixture(autouse=True)
def database(tmp_path, monkeypatch) -> Iterator[None]:
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with TestingSessionLocal() as db:
        db.add_all([Category(name="Glace"), Category(name="Sorbet")])
        db.commit()
    monkeypatch.setattr(storage, "upload_directory", lambda: tmp_path)
    yield


@pytest.fixture
def client() -> Iterator[TestClient]:
    def override_get_db() -> Iterator[Session]:
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def category_id_for(name: str) -> int:
    with TestingSessionLocal() as db:
        return db.scalar(select(Category.id).where(Category.name == name))


def register_and_login(client: TestClient, username: str) -> dict[str, str]:
    email = f"{username}@example.com"
    client.post("/api/auth/register", json={"email": email, "username": username, "password": "password123"})
    response = client.post("/api/auth/login", json={"email": email, "password": "password123"})
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.fixture
def alice_headers(client: TestClient) -> dict[str, str]:
    return register_and_login(client, "alice")


@pytest.fixture
def bob_headers(client: TestClient) -> dict[str, str]:
    return register_and_login(client, "bob")


@pytest.fixture
def ice_cream_id() -> int:
    return category_id_for("Glace")


@pytest.fixture
def sorbet_id() -> int:
    return category_id_for("Sorbet")


def recipe_payload(category_id: int, title: str = "Tarte aux pommes") -> dict:
    return {
        "title": title,
        "description": "Une tarte simple.",
        "category_id": category_id,
        "prep_time_min": 20,
        "cook_time_min": 40,
        "servings": 6,
        "ingredients": [
            {"name": "Pommes", "quantity": "4", "unit": None},
            {"name": "Farine", "quantity": "200", "unit": "g"},
        ],
        "steps": [{"instruction": "Éplucher les pommes."}, {"instruction": "Cuire 40 minutes."}],
    }


def png_bytes() -> bytes:
    buffer = BytesIO()
    Image.new("RGB", (8, 8), "red").save(buffer, format="PNG")
    return buffer.getvalue()
