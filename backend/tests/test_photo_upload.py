import uuid

import pytest
from fastapi import HTTPException

import routers.photos as photo_routes
from models.photos import PhotoUploadComplete


class FakeCursor:
    def sort(self, *args, **kwargs):
        return self

    def limit(self, count):
        return self

    async def to_list(self, length):
        return []


class FakePhotos:
    def __init__(self):
        self.record = None

    async def find_one(self, query):
        return None

    def find(self, query):
        return FakeCursor()

    async def insert_one(self, record):
        self.record = record


def _install_fake_db(monkeypatch):
    collection = FakePhotos()
    monkeypatch.setattr(photo_routes, "db", type("FakeDB", (), {"photos": collection})())
    return collection


@pytest.mark.asyncio
async def test_complete_photo_upload_saves_verified_cloudinary_url(monkeypatch):
    collection = _install_fake_db(monkeypatch)
    photo_id = str(uuid.uuid4())
    public_id = f"{photo_routes.APP_NAME}/date-photos/{photo_id}"
    asset = {
        "public_id": public_id,
        "format": "jpg",
        "bytes": 1234,
        "secure_url": "https://res.cloudinary.com/test-cloud/image/upload/photo.jpg",
    }
    monkeypatch.setattr(photo_routes, "get_uploaded_asset", lambda requested_id: asset)

    photo = await photo_routes.complete_photo_upload(
        PhotoUploadComplete(id=photo_id, original_filename="date.jpg", uploaded_by="Player Two")
    )

    assert photo.url == asset["secure_url"]
    assert photo.content_type == "image/jpeg"
    assert photo.size == 1234
    assert collection.record["storage_path"] == public_id
    assert collection.record["uploaded_by"] == "Player Two"


@pytest.mark.asyncio
async def test_complete_photo_upload_deletes_oversized_cloudinary_asset(monkeypatch):
    _install_fake_db(monkeypatch)
    photo_id = str(uuid.uuid4())
    public_id = f"{photo_routes.APP_NAME}/date-photos/{photo_id}"
    asset = {
        "public_id": public_id,
        "format": "jpg",
        "bytes": photo_routes.MAX_BYTES + 1,
        "secure_url": "https://res.cloudinary.com/test-cloud/image/upload/photo.jpg",
    }
    deleted = []
    monkeypatch.setattr(photo_routes, "get_uploaded_asset", lambda requested_id: asset)
    monkeypatch.setattr(photo_routes, "delete_uploaded_asset", deleted.append)

    with pytest.raises(HTTPException) as error:
        await photo_routes.complete_photo_upload(PhotoUploadComplete(id=photo_id))

    assert error.value.status_code == 413
    assert deleted == [public_id]
