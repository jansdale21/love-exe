import os
import time
import uuid
from urllib.parse import urlparse

import cloudinary
import cloudinary.api
import cloudinary.uploader
import cloudinary.utils
from cloudinary.exceptions import Error as CloudinaryError
import requests

APP_NAME = "love-exe-365-day-quest"


class StorageError(RuntimeError):
    pass


class StorageNotConfigured(StorageError):
    pass


def _configure_cloudinary() -> tuple[str, str, str]:
    cloud_name = os.environ.get("CLOUDINARY_CLOUD_NAME")
    api_key = os.environ.get("CLOUDINARY_API_KEY")
    api_secret = os.environ.get("CLOUDINARY_API_SECRET")
    if not cloud_name or not api_key or not api_secret:
        raise StorageNotConfigured("Cloudinary credentials are missing")
    cloudinary.config(
        cloud_name=cloud_name,
        api_key=api_key,
        api_secret=api_secret,
        secure=True,
    )
    return cloud_name, api_key, api_secret


def create_upload_signature() -> dict:
    """Create signed browser-upload parameters without exposing the API secret."""
    cloud_name, api_key, api_secret = _configure_cloudinary()
    photo_id = str(uuid.uuid4())
    public_id = f"{APP_NAME}/date-photos/{photo_id}"
    timestamp = int(time.time())
    params = {"timestamp": timestamp, "public_id": public_id, "overwrite": "false"}
    try:
        signature = cloudinary.utils.api_sign_request(params, api_secret)
    except CloudinaryError as exc:
        raise StorageError("Cloudinary upload signing failed") from exc
    return {
        "id": photo_id,
        "cloud_name": cloud_name,
        "api_key": api_key,
        "timestamp": timestamp,
        "public_id": public_id,
        "overwrite": "false",
        "signature": signature,
    }


def get_uploaded_asset(public_id: str) -> dict:
    """Fetch trusted metadata for an uploaded Cloudinary image."""
    _configure_cloudinary()
    try:
        return cloudinary.api.resource(public_id, resource_type="image", type="upload")
    except CloudinaryError as exc:
        raise StorageError("Cloudinary image could not be verified") from exc


def delete_uploaded_asset(public_id: str) -> None:
    """Delete an uploaded image that fails server-side validation."""
    _configure_cloudinary()
    try:
        result = cloudinary.uploader.destroy(public_id, resource_type="image", type="upload")
    except CloudinaryError as exc:
        raise StorageError("Cloudinary image cleanup failed") from exc
    if result.get("result") not in ("ok", "not found"):
        raise StorageError("Cloudinary did not confirm image cleanup")


def get_object(path: str) -> tuple[bytes, str]:
    """Download an image from its Cloudinary URL."""
    parsed = urlparse(path)
    if parsed.scheme != "https" or parsed.hostname != "res.cloudinary.com":
        raise StorageError("Photo does not have a Cloudinary URL")
    resp = requests.get(path, timeout=60)
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")
