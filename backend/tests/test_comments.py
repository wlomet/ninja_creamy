from fastapi.testclient import TestClient

from tests.conftest import recipe_payload


def test_comment_requires_authentication(client: TestClient, ice_cream_id: int, alice_headers: dict[str, str]) -> None:
    recipe_id = client.post("/api/recipes", json=recipe_payload(ice_cream_id), headers=alice_headers).json()["id"]

    response = client.post(f"/api/recipes/{recipe_id}/comments", json={"content": "Super !"})

    assert response.status_code == 401


def test_comment_is_added_and_listed_with_author(
    client: TestClient, alice_headers: dict[str, str], bob_headers: dict[str, str], ice_cream_id: int
) -> None:
    recipe_id = client.post("/api/recipes", json=recipe_payload(ice_cream_id), headers=alice_headers).json()["id"]

    created = client.post(f"/api/recipes/{recipe_id}/comments", json={"content": "Super !"}, headers=bob_headers)
    listed = client.get(f"/api/recipes/{recipe_id}/comments")

    assert created.status_code == 201
    assert listed.status_code == 200
    assert len(listed.json()) == 1
    assert listed.json()[0]["author_username"] == "bob"
    assert listed.json()[0]["content"] == "Super !"


def test_only_author_can_delete_comment(
    client: TestClient, alice_headers: dict[str, str], bob_headers: dict[str, str], ice_cream_id: int
) -> None:
    recipe_id = client.post("/api/recipes", json=recipe_payload(ice_cream_id), headers=alice_headers).json()["id"]
    comment_id = client.post(
        f"/api/recipes/{recipe_id}/comments", json={"content": "Bien"}, headers=bob_headers
    ).json()["id"]

    forbidden = client.delete(f"/api/comments/{comment_id}", headers=alice_headers)
    deleted = client.delete(f"/api/comments/{comment_id}", headers=bob_headers)

    assert forbidden.status_code == 403
    assert deleted.status_code == 204
    assert client.get(f"/api/recipes/{recipe_id}/comments").json() == []
