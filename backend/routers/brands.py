from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from models import User, Brand
from schemas import BrandCreate, BrandRead
from auth import get_current_user
from scrapers.scraper_manager import run_collection

router = APIRouter(prefix="/brands", tags=["brands"])

@router.post("", response_model=BrandRead)
def create_brand(
    brand_data: BrandCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    new_brand = Brand(
        user_id=current_user.id,
        name=brand_data.name,
        industry=brand_data.industry,
        description=brand_data.description,
        keywords=brand_data.keywords,
        competitors=brand_data.competitors,
        aspects=brand_data.aspects,
        data_sources=brand_data.data_sources
    )
    db.add(new_brand)
    db.commit()
    db.refresh(new_brand)
    return new_brand

@router.get("", response_model=List[BrandRead])
def list_brands(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brands = db.query(Brand).filter(Brand.user_id == current_user.id).all()
    return brands

@router.get("/me", response_model=BrandRead)
def get_my_brand(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # For now, users have one primary brand
    brand = db.query(Brand).filter(Brand.user_id == current_user.id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")
    return brand

@router.get("/{brand_id}", response_model=BrandRead)
def get_brand(
    brand_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")
    return brand

@router.put("/{brand_id}", response_model=BrandRead)
def update_brand(
    brand_id: int,
    brand_data: BrandCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")
        
    brand.name = brand_data.name
    brand.industry = brand_data.industry
    brand.description = brand_data.description
    brand.keywords = brand_data.keywords
    brand.competitors = brand_data.competitors
    brand.aspects = brand_data.aspects
    brand.data_sources = brand_data.data_sources

    db.commit()
    db.refresh(brand)
    return brand

@router.post("/{brand_id}/collect")
def collect_brand_data(
    brand_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    brand = db.query(Brand).filter(Brand.id == brand_id, Brand.user_id == current_user.id).first()
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")
        
    success = run_collection(brand_id, db)
    if not success:
        raise HTTPException(status_code=500, detail="Failed to run data collection.")
        
    return {"message": f"Data collection for {brand.name} completed successfully."}
