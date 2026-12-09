from pydantic import BaseModel, ConfigDict, EmailStr, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

class GoogleAuthRequest(BaseModel):
    credential: str

class UserCreate(BaseModel):
    google_id: Optional[str] = None
    email: EmailStr
    name: str

class UserRead(UserCreate):
    id: int
    picture: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead


class EmailOtpRequest(BaseModel):
    email: EmailStr


class EmailOtpVerifyRequest(BaseModel):
    email: EmailStr
    otp: str = Field(min_length=6, max_length=6)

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
