from database import SessionLocal
from models import User, Article

db = SessionLocal()

user = User(
    google_id="123",
    email="test@test.com",
    name="Test User",
    picture=""
)

db.add(user)
db.commit()

article = Article(
    source="test",
    title="Hello World",
    description="Test article"
)

db.add(article)
db.commit()

db.close()

print("Inserted successfully")
from database import SessionLocal
from models import User, Article

db = SessionLocal()

user = User(
    google_id="123",
    email="test@test.com",
    name="Test User",
    picture=""
)

db.add(user)
db.commit()

article = Article(
    source="test",
    title="Hello World",
    description="Test article"
)

db.add(article)
db.commit()

db.close()

print("Inserted successfully")