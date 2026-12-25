import uuid

import pytest

import storage


def test_create_upload_signature_requires_cloudinary_credentials(monkeypatch):
    for key in ("CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"):
        monkeypatch.delenv(key, raising=False)

    with pytest.raises(storage.StorageNotConfigured):
        storage.create_upload_signature()


def test_create_upload_signature_signs_private_upload_parameters(monkeypatch):
    monkeypatch.setenv("CLOUDINARY_CLOUD_NAME", "test-cloud")
    monkeypatch.setenv("CLOUDINARY_API_KEY", "test-key")
    monkeypatch.setenv("CLOUDINARY_API_SECRET", "test-secret")
    monkeypatch.setattr(storage.cloudinary, "config", lambda **kwargs: None)
    monkeypatch.setattr(storage.time, "time", lambda: 1_700_000_000)
    photo_id = uuid.UUID("a41a5c62-2cb2-41a3-a736-f771c4ec228f")
    monkeypatch.setattr(storage.uuid, "uuid4", lambda: photo_id)
    signed = {}

    def fake_sign(params, api_secret):
        signed.update(params)
        assert api_secret == "test-secret"
        return "signed-value"

    monkeypatch.setattr(storage.cloudinary.utils, "api_sign_request", fake_sign)
    result = storage.create_upload_signature()

    expected_public_id = f"{storage.APP_NAME}/date-photos/{photo_id}"
    assert signed == {
        "timestamp": 1_700_000_000,
        "public_id": expected_public_id,
        "overwrite": "false",
    }
    assert result == {
        "id": str(photo_id),
        "cloud_name": "test-cloud",
        "api_key": "test-key",
        "timestamp": 1_700_000_000,
        "public_id": expected_public_id,
        "overwrite": "false",
        "signature": "signed-value",
    }
    assert "api_secret" not in result


def test_get_uploaded_asset_uses_cloudinary_admin_metadata(monkeypatch):
    monkeypatch.setenv("CLOUDINARY_CLOUD_NAME", "test-cloud")
    monkeypatch.setenv("CLOUDINARY_API_KEY", "test-key")
    monkeypatch.setenv("CLOUDINARY_API_SECRET", "test-secret")
    monkeypatch.setattr(storage.cloudinary, "config", lambda **kwargs: None)
    expected = {"public_id": "love-exe/date-photos/photo-id", "bytes": 1234}
    calls = {}

    def fake_resource(public_id, **kwargs):
        calls.update(public_id=public_id, **kwargs)
        return expected

    monkeypatch.setattr(storage.cloudinary.api, "resource", fake_resource)

    result = storage.get_uploaded_asset("love-exe/date-photos/photo-id")

    assert calls == {
        "public_id": "love-exe/date-photos/photo-id",
        "resource_type": "image",
        "type": "upload",
    }
    assert result is expected
