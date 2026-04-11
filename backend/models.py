from sqlalchemy import Column, Integer, String, Text

from database import Base


class Article(Base):
    __tablename__ = "articles"

    id = Column(Integer, primary_key=True, index=True)
    source = Column(String(255), nullable=False)
    title = Column(String(512), nullable=False)
    description = Column(Text, nullable=True)
    content = Column(Text, nullable=True)
    published_at = Column(String(100), nullable=True)
    url = Column(String(1024), nullable=True)
