from fastapi.testclient import TestClient

from tests.conftest import recipe_payload


def test_create_recipe_requires_authentication(client: TestClient, ice_cream_id: int) -> None:
    response = client.post("/api/recipes", json=recipe_payload(ice_cream_id))

    assert response.status_code == 401


def test_create_and_fetch_recipe_with_ingredients_and_steps(
    client: TestClient, alice_headers: dict[str, str], ice_cream_id: int
) -> None:
    created = client.post("/api/recipes", json=recipe_payload(ice_cream_id), headers=alice_headers)
    recipe_id = created.json()["id"]

    response = client.get(f"/api/recipes/{recipe_id}")

    assert created.status_code == 201
    assert response.status_code == 200
    body = response.json()
    assert body["owner_username"] == "alice"
    assert body["category"]["name"] == "Glace"
    assert [item["name"] for item in body["ingredients"]] == ["Pommes", "Farine"]
    assert [step["instruction"] for step in body["steps"]] == ["Éplucher les pommes.", "Cuire 40 minutes."]


def test_list_recipes_filters_by_search_and_category(
    client: TestClient, alice_headers: dict[str, str], ice_cream_id: int, sorbet_id: int
) -> None:
    client.post("/api/recipes", json=recipe_payload(ice_cream_id, "Tarte aux pommes"), headers=alice_headers)
    client.post("/api/recipes", json=recipe_payload(sorbet_id, "Poulet rôti"), headers=alice_headers)

    by_search = client.get("/api/recipes", params={"search": "TARTE"})
    by_category = client.get("/api/recipes", params={"category_id": sorbet_id})

    assert by_search.json()["total"] == 1
    assert by_search.json()["items"][0]["title"] == "Tarte aux pommes"
    assert by_category.json()["total"] == 1
    assert by_category.json()["items"][0]["title"] == "Poulet rôti"


def test_only_owner_can_update_recipe(
    client: TestClient, alice_headers: dict[str, str], bob_headers: dict[str, str], ice_cream_id: int
) -> None:
    recipe_id = client.post("/api/recipes", json=recipe_payload(ice_cream_id), headers=alice_headers).json()["id"]
    changed = {**recipe_payload(ice_cream_id, "Tarte modifiée"), "ingredients": [{"name": "Sucre"}]}

    forbidden = client.put(f"/api/recipes/{recipe_id}", json=changed, headers=bob_headers)
    updated = client.put(f"/api/recipes/{recipe_id}", json=changed, headers=alice_headers)

    assert forbidden.status_code == 403
    assert updated.status_code == 200
    assert updated.json()["title"] == "Tarte modifiée"
    assert [item["name"] for item in updated.json()["ingredients"]] == ["Sucre"]


def test_only_owner_can_delete_recipe(
    client: TestClient, alice_headers: dict[str, str], bob_headers: dict[str, str], ice_cream_id: int
) -> None:
    recipe_id = client.post("/api/recipes", json=recipe_payload(ice_cream_id), headers=alice_headers).json()["id"]

    forbidden = client.delete(f"/api/recipes/{recipe_id}", headers=bob_headers)
    deleted = client.delete(f"/api/recipes/{recipe_id}", headers=alice_headers)

    assert forbidden.status_code == 403
    assert deleted.status_code == 204
    assert client.get(f"/api/recipes/{recipe_id}").status_code == 404


def test_unknown_category_is_rejected(client: TestClient, alice_headers: dict[str, str]) -> None:
    response = client.post("/api/recipes", json=recipe_payload(9999), headers=alice_headers)

    assert response.status_code == 400


def test_recipe_requires_at_least_one_ingredient(
    client: TestClient, alice_headers: dict[str, str], ice_cream_id: int
) -> None:
    response = client.post(
        "/api/recipes", json={**recipe_payload(ice_cream_id), "ingredients": []}, headers=alice_headers
    )

    assert response.status_code == 422


def test_serve_type_is_optional_and_can_be_updated(
    client: TestClient, alice_headers: dict[str, str], ice_cream_id: int
) -> None:
    recipe_id = client.post("/api/recipes", json=recipe_payload(ice_cream_id), headers=alice_headers).json()["id"]
    assert client.get(f"/api/recipes/{recipe_id}").json()["serve_type"] is None

    client.put(
        f"/api/recipes/{recipe_id}", json={**recipe_payload(ice_cream_id), "serve_type": "both"}, headers=alice_headers
    )

    assert client.get(f"/api/recipes/{recipe_id}").json()["serve_type"] == "both"


def test_unknown_serve_type_is_rejected(client: TestClient, alice_headers: dict[str, str], ice_cream_id: int) -> None:
    response = client.post(
        "/api/recipes", json={**recipe_payload(ice_cream_id), "serve_type": "cone"}, headers=alice_headers
    )

    assert response.status_code == 422
