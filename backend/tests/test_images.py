from fastapi.testclient import TestClient
from pathlib import Path

from tests.conftest import png_bytes, recipe_payload


def create_recipe(client: TestClient, headers: dict[str, str], category_id: int) -> int:
    return client.post("/api/recipes", json=recipe_payload(category_id), headers=headers).json()["id"]


def upload(client: TestClient, recipe_id: int, headers: dict[str, str], data: bytes, name: str = "photo.png"):
    return client.post(
        f"/api/recipes/{recipe_id}/images",
        files={"file": (name, data, "image/png")},
        headers=headers,
    )


def test_first_uploaded_image_becomes_main(
    client: TestClient, alice_headers: dict[str, str], ice_cream_id: int, tmp_path: Path
) -> None:
    recipe_id = create_recipe(client, alice_headers, ice_cream_id)

    response = upload(client, recipe_id, alice_headers, png_bytes())

    assert response.status_code == 201
    body = response.json()
    assert body["is_main"] is True
    assert body["url"].startswith("/uploads/")
    assert (tmp_path / body["url"].removeprefix("/uploads/")).exists()


def test_set_main_image_switches_previous_main(
    client: TestClient, alice_headers: dict[str, str], ice_cream_id: int
) -> None:
    recipe_id = create_recipe(client, alice_headers, ice_cream_id)
    upload(client, recipe_id, alice_headers, png_bytes())
    second = upload(client, recipe_id, alice_headers, png_bytes()).json()

    client.patch(f"/api/recipes/{recipe_id}/images/{second['id']}", headers=alice_headers)
    images = client.get(f"/api/recipes/{recipe_id}").json()["images"]

    assert [image["is_main"] for image in images] == [False, True]


def test_deleting_main_image_promotes_next_one(
    client: TestClient, alice_headers: dict[str, str], ice_cream_id: int, tmp_path: Path
) -> None:
    recipe_id = create_recipe(client, alice_headers, ice_cream_id)
    first = upload(client, recipe_id, alice_headers, png_bytes()).json()
    upload(client, recipe_id, alice_headers, png_bytes())

    deleted = client.delete(f"/api/recipes/{recipe_id}/images/{first['id']}", headers=alice_headers)
    images = client.get(f"/api/recipes/{recipe_id}").json()["images"]

    assert deleted.status_code == 204
    assert len(images) == 1
    assert images[0]["is_main"] is True
    assert not (tmp_path / first["url"].removeprefix("/uploads/")).exists()


def test_rejects_file_that_is_not_an_image(
    client: TestClient, alice_headers: dict[str, str], ice_cream_id: int
) -> None:
    recipe_id = create_recipe(client, alice_headers, ice_cream_id)

    response = upload(client, recipe_id, alice_headers, b"this is not an image", name="notes.png")

    assert response.status_code == 400


def test_rejects_file_larger_than_five_megabytes(
    client: TestClient, alice_headers: dict[str, str], ice_cream_id: int
) -> None:
    recipe_id = create_recipe(client, alice_headers, ice_cream_id)

    response = upload(client, recipe_id, alice_headers, b"x" * (5 * 1024 * 1024 + 1), name="big.png")

    assert response.status_code == 413


def test_only_owner_can_upload_image(
    client: TestClient, alice_headers: dict[str, str], bob_headers: dict[str, str], ice_cream_id: int
) -> None:
    recipe_id = create_recipe(client, alice_headers, ice_cream_id)

    response = upload(client, recipe_id, bob_headers, png_bytes())

    assert response.status_code == 403


def test_recipe_is_limited_to_ten_images(client: TestClient, alice_headers: dict[str, str], ice_cream_id: int) -> None:
    recipe_id = create_recipe(client, alice_headers, ice_cream_id)
    for _ in range(10):
        assert upload(client, recipe_id, alice_headers, png_bytes()).status_code == 201

    response = upload(client, recipe_id, alice_headers, png_bytes())

    assert response.status_code == 400
