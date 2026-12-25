import logging
import uuid
from datetime import datetime, timezone
from typing import List
from urllib.parse import urlparse

import requests
from fastapi import APIRouter, HTTPException, Response
from pymongo import ReturnDocument
from starlette.concurrency import run_in_threadpool

from lib.db import db
from models.photos import Photo, PhotoReorder, PhotoUpdate, PhotoUploadComplete, PhotoUploadSignature
from storage import (
    APP_NAME,
    StorageError,
    StorageNotConfigured,
    create_upload_signature,
    delete_uploaded_asset,
    get_object,
    get_uploaded_asset,
)

router = APIRouter()
logger = logging.getLogger(__name__)

MAX_BYTES = 15 * 1024 * 1024
MIME_TYPES = {
    "jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png",
    "gif": "image/gif", "webp": "image/webp",
}


def _utc(value):
    if isinstance(value, datetime) and value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def to_photo(doc: dict) -> Photo:
    created = _utc(doc["created_at"])
    return Photo(
        id=doc["id"],
        url=doc.get("storage_url") or f"/api/photos/{doc['id']}/file",
        caption=doc.get("caption", ""),
        favorite=doc.get("favorite", False),
        order=doc.get("order", 0),
        uploaded_by=doc.get("uploaded_by", "Player One"),
        original_filename=doc.get("original_filename", ""),
        content_type=doc["content_type"],
        size=doc["size"],
        created_at=created,
        taken_at=_utc(doc.get("taken_at")),
    )


def storage_error(exc: Exception) -> HTTPException:
    status = getattr(getattr(exc, "response", None), "status_code", None)
    logger.error("storage error: %s (status=%s)", type(exc).__name__, status)
    if isinstance(exc, StorageNotConfigured):
        return HTTPException(503, "Photo storage is not configured. Add Cloudinary credentials to the backend environment.")
    return HTTPException(502, "Photo storage is unavailable right now. Please try again.")


async def discard_uploaded_asset(public_id: str) -> None:
    try:
        await run_in_threadpool(delete_uploaded_asset, public_id)
    except StorageError as exc:
        raise storage_error(exc)


@router.get("/photos", response_model=List[Photo])
async def list_photos():
    docs = await db.photos.find({"is_deleted": False}).sort([("order", 1), ("created_at", 1)]).to_list(1000)
    return [to_photo(d) for d in docs]


@router.post("/photos/upload-signature", response_model=PhotoUploadSignature)
async def sign_photo_upload():
    try:
        return await run_in_threadpool(create_upload_signature)
    except StorageError as exc:
        raise storage_error(exc)


@router.post("/photos", response_model=Photo)
async def complete_photo_upload(body: PhotoUploadComplete):
    try:
        photo_id = str(uuid.UUID(body.id))
    except ValueError:
        raise HTTPException(422, "id must be a UUID returned by the upload-signature endpoint")
    existing = await db.photos.find_one({"id": photo_id})
    if existing:
        if existing.get("is_deleted", False):
            raise HTTPException(409, "This photo upload has already been registered")
        return to_photo(existing)
    public_id = f"{APP_NAME}/date-photos/{photo_id}"
    try:
        asset = await run_in_threadpool(get_uploaded_asset, public_id)
    except StorageError as exc:
        raise storage_error(exc)
    if asset.get("public_id") != public_id:
        raise HTTPException(422, "Cloudinary upload does not match the signed photo id")

    content_type = MIME_TYPES.get(str(asset.get("format", "")).lower())
    size = asset.get("bytes")
    secure_url = asset.get("secure_url")
    if not content_type:
        await discard_uploaded_asset(public_id)
        raise HTTPException(415, "Only JPG, PNG, WEBP or GIF photos are allowed")
    if not isinstance(size, int) or size <= 0:
        raise HTTPException(502, "Cloudinary returned invalid photo metadata")
    if size > MAX_BYTES:
        await discard_uploaded_asset(public_id)
        raise HTTPException(413, "Photo is too large (max 15 MB)")
    if not isinstance(secure_url, str):
        raise HTTPException(502, "Cloudinary returned an incomplete photo URL")
    parsed_url = urlparse(secure_url)
    if parsed_url.scheme != "https" or parsed_url.hostname != "res.cloudinary.com":
        raise HTTPException(502, "Cloudinary returned an invalid photo URL")

    last = await db.photos.find({"is_deleted": False}).sort("order", -1).limit(1).to_list(1)
    record = {
        "id": photo_id,
        "storage_path": public_id,
        "storage_url": secure_url,
        "original_filename": body.original_filename.strip(),
        "content_type": content_type,
        "size": size,
        "caption": body.caption.strip(),
        "favorite": False,
        "order": (last[0]["order"] + 1) if last else 0,
        "uploaded_by": body.uploaded_by,
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc),
        "taken_at": _utc(body.taken_at),
    }
    await db.photos.insert_one(record.copy())
    return to_photo(record)


@router.get("/photos/{id}/file")
async def photo_file(id: str):
    doc = await db.photos.find_one({"id": id, "is_deleted": False})
    if not doc:
        raise HTTPException(404, "Photo not found")
    try:
        data, _ = await run_in_threadpool(get_object, doc.get("storage_url") or doc["storage_path"])
    except (requests.RequestException, StorageError) as exc:
        raise storage_error(exc)
    return Response(
        content=data,
        media_type=doc["content_type"],
        headers={"Cache-Control": "private, max-age=31536000, immutable"},
    )


@router.patch("/photos/{id}", response_model=Photo)
async def update_photo(id: str, body: PhotoUpdate):
    changes = body.model_dump(exclude_none=True)
    if "caption" in changes:
        changes["caption"] = changes["caption"].strip()
    if changes:
        doc = await db.photos.find_one_and_update(
            {"id": id, "is_deleted": False}, {"$set": changes}, return_document=ReturnDocument.AFTER
        )
    else:
        doc = await db.photos.find_one({"id": id, "is_deleted": False})
    if not doc:
        raise HTTPException(404, "Photo not found")
    return to_photo(doc)


@router.post("/photos/reorder", response_model=List[Photo])
async def reorder_photos(body: PhotoReorder):
    for idx, pid in enumerate(body.ids):
        await db.photos.update_one({"id": pid, "is_deleted": False}, {"$set": {"order": idx}})
    return await list_photos()


@router.delete("/photos/{id}")
async def delete_photo(id: str):
    res = await db.photos.update_one({"id": id, "is_deleted": False}, {"$set": {"is_deleted": True}})
    if res.matched_count == 0:
        raise HTTPException(404, "Photo not found")
    return {"ok": True}
