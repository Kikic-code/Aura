from pydantic import BaseModel, ConfigDict
from typing import List, Optional, Dict, Any
from datetime import datetime

class UserCreate(BaseModel):
    google_id: str
    email: str
    name: str

class UserRead(UserCreate):
    id: int
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead

class BrandCreate(BaseModel):
    name: str
    industry: Optional[str] = None
    description: Optional[str] = None
    keywords: List[str] = []
    competitors: List[str] = []
    aspects: List[str] = []
    data_sources: Dict[str, bool] = {"youtube": True, "reddit": True, "news": True, "rss": False}

class BrandRead(BrandCreate):
    id: int
    user_id: int
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)
