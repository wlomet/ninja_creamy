from fastapi.testclient import TestClient


def test_register_creates_user_without_password_hash(client: TestClient) -> None:
    response = client.post(
        "/api/auth/register",
        json={"email": "Carol@Example.com", "username": "carol", "password": "password123"},
    )

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "carol@example.com"
    assert body["username"] == "carol"
    assert "password_hash" not in body
    assert "password" not in body


def test_register_rejects_duplicate_email(client: TestClient) -> None:
    payload = {"email": "dup@example.com", "username": "dup1", "password": "password123"}
    client.post("/api/auth/register", json=payload)

    response = client.post("/api/auth/register", json={**payload, "username": "dup2"})

    assert response.status_code == 409


def test_register_rejects_duplicate_username(client: TestClient) -> None:
    client.post("/api/auth/register", json={"email": "a@example.com", "username": "same", "password": "password123"})

    response = client.post("/api/auth/register", json={"email": "b@example.com", "username": "same", "password": "password123"})

    assert response.status_code == 409


def test_register_rejects_password_longer_than_72_bytes(client: TestClient) -> None:
    response = client.post(
        "/api/auth/register",
        json={"email": "long@example.com", "username": "longpass", "password": "é" * 40},
    )

    assert response.status_code == 422


def test_login_returns_token_usable_on_me(client: TestClient) -> None:
    client.post("/api/auth/register", json={"email": "dan@example.com", "username": "dan", "password": "password123"})

    login = client.post("/api/auth/login", json={"email": "dan@example.com", "password": "password123"})
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {login.json()['access_token']}"})

    assert login.status_code == 200
    assert me.status_code == 200
    assert me.json()["username"] == "dan"


def test_login_rejects_wrong_password(client: TestClient) -> None:
    client.post("/api/auth/register", json={"email": "eve@example.com", "username": "eve", "password": "password123"})

    response = client.post("/api/auth/login", json={"email": "eve@example.com", "password": "wrong-password"})

    assert response.status_code == 401


def test_me_requires_token(client: TestClient) -> None:
    response = client.get("/api/auth/me")

    assert response.status_code == 401


def test_categories_are_seeded_and_listed(client: TestClient) -> None:
    response = client.get("/api/categories")

    assert response.status_code == 200
    assert [category["name"] for category in response.json()] == ["Glace", "Sorbet"]
