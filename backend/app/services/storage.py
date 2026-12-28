import uuid
from io import BytesIO
from pathlib import Path

from fastapi import HTTPException, UploadFile, status
from PIL import Image

from app.core.config import get_settings

MAX_IMAGE_BYTES = 5 * 1024 * 1024
MAX_IMAGES_PER_RECIPE = 10
EXTENSIONS = {"JPEG": "jpg", "PNG": "png", "WEBP": "webp"}


def upload_directory() -> Path:
    path = get_settings().upload_path
    path.mkdir(parents=True, exist_ok=True)
    return path


def save_image(file: UploadFile) -> str:
    data = file.file.read(MAX_IMAGE_BYTES + 1)
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=status.HTTP_413_CONTENT_TOO_LARGE, detail="Image trop volumineuse (5 Mo maximum).")
    extension = detect_extension(data)
    filename = f"{uuid.uuid4().hex}.{extension}"
    (upload_directory() / filename).write_bytes(data)
    return filename


def detect_extension(data: bytes) -> str:
    try:
        with Image.open(BytesIO(data)) as image:
            image_format = image.format
            image.verify()
    except (OSError, SyntaxError, Image.DecompressionBombError) as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Le fichier n'est pas une image valide.") from exc
    if image_format not in EXTENSIONS:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Format non accepté : JPEG, PNG ou WEBP uniquement.")
    return EXTENSIONS[image_format]


def delete_files(filenames: list[str]) -> None:
    for filename in filenames:
        (upload_directory() / filename).unlink(missing_ok=True)
