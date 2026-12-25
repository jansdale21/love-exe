from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, Field

Uploader = Literal["Player One", "Player Two"]


class Photo(BaseModel):
    id: str
    url: str
    caption: str = ""
    favorite: bool = False
    order: int = 0
    uploaded_by: Uploader = "Player One"
    original_filename: str = ""
    content_type: str
    size: int
    created_at: datetime
    taken_at: Optional[datetime] = None


class PhotoUpdate(BaseModel):
    caption: Optional[str] = Field(default=None, max_length=140)
    favorite: Optional[bool] = None


class PhotoUploadSignature(BaseModel):
    id: str
    cloud_name: str
    api_key: str
    timestamp: int
    public_id: str
    overwrite: bool
    signature: str


class PhotoUploadComplete(BaseModel):
    id: str
    original_filename: str = Field(default="", max_length=255)
    caption: str = Field(default="", max_length=140)
    uploaded_by: Uploader = "Player One"
    taken_at: Optional[datetime] = None


class PhotoReorder(BaseModel):
    ids: List[str] = Field(min_length=1, max_length=500)
