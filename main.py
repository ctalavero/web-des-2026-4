"""
main.py — FastAPI бекенд для Лабораторної роботи №4
Реалізовано:
- SQLite (вбудований sqlite3)
- Авторизація (JWT) + bcrypt хешування
- CRUD операції (Товари, Новини)
- Ролі (admin, user)
- Збереження статичних файлів (фронтенд)
"""

import sqlite3
import jwt
import datetime
from pathlib import Path
from typing import Optional, List
from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.staticfiles import StaticFiles
from passlib.context import CryptContext
from pydantic import BaseModel

# ── Налаштування ────────────────────────────────────────────────────────
BASE_DIR = Path(__file__).parent
DB_PATH = BASE_DIR / "database.sqlite"
SECRET_KEY = "super-secret-key-for-lab4"
ALGORITHM = "HS256"

# ── Хешування паролів ───────────────────────────────────────────────────
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

# ── База даних (SQLite) ─────────────────────────────────────────────────
def get_db():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Таблиця Users
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT DEFAULT 'user'
        )
    """)
    
    # Таблиця Products
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            type TEXT NOT NULL,
            price INTEGER NOT NULL,
            oldPrice INTEGER,
            description TEXT,
            image TEXT,
            tags TEXT,
            rating REAL,
            players TEXT,
            playTime TEXT,
            popularity INTEGER DEFAULT 0
        )
    """)
    
    # Таблиця News
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS news (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            date TEXT NOT NULL,
            status TEXT NOT NULL,
            summary TEXT,
            content TEXT
        )
    """)
    
    # Таблиця Orders
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            total_price INTEGER NOT NULL,
            status TEXT DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )
    """)
    
    # Таблиця Gallery
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS gallery (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            image TEXT NOT NULL,
            title TEXT NOT NULL
        )
    """)
    
    # Seed data (якщо таблиці порожні)
    cursor.execute("SELECT COUNT(*) FROM users")
    if cursor.fetchone()[0] == 0:
        admin_pass = get_password_hash("admin")
        user_pass = get_password_hash("user")
        cursor.execute("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
                       ("Admin", "admin", admin_pass, "admin"))
        cursor.execute("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
                       ("User", "user", user_pass, "user"))
                       
    cursor.execute("SELECT COUNT(*) FROM products")
    if cursor.fetchone()[0] == 0:
        initial_products = [
            ("Catan (Колонізатори)", "strategy", 1850, 2200, "Легендарна стратегія, де гравці колонізують острів Катан, видобуваючи ресурси та будуючи поселення.", "https://slingi.md/sites/default/files/styles/product_full/public/image_0.jpg", "ресурси,торгівля,острів", 4.8, "3-4", "60-120 хв", 10),
            ("Ticket to Ride: Europe", "strategy", 2100, None, "Прокладайте залізничні маршрути через всю Європу. Прості правила та глибока стратегія.", "https://gallu.com.ua/content/images/20/600x600l80br70/kvytok-na-poizd-yevropa-ticket-to-ride.-europe-74224712147711.webp", "поїзди,маршрути,сім'я", 4.9, "2-5", "30-60 хв", 15),
            ("Уно (UNO)", "card", 250, 300, "Найвідоміша карткова гра у світі. Мета — першим позбутися всіх карт.", "", "швидка,кольори,сім'я", 4.5, "2-10", "15-30 хв", 50),
            ("Вибухові кошенята", "card", 850, None, "Карткова версія російської рулетки з кошенятами, лазерами та козлами.", "https://content1.rozetka.com.ua/goods/images/big/410396834.jpg", "весело,рулетка,гумор", 4.7, "2-5", "15 хв", 35),
            ("Пандемія (Pandemic)", "coop", 1950, None, "Кооперативна гра, де ви працюєте разом, щоб врятувати світ від чотирьох небезпечних хвороб.", "", "хвороби,порятунок світу,кооператив", 4.8, "2-4", "45-60 хв", 8),
            ("Gloomhaven (Похмура гавань)", "coop", 6500, 7200, "Масштабна кооперативна гра з тактичними боями та розвитком персонажів.", "", "рпг,фентезі,кампанія", 5.0, "1-4", "60-120 хв", 3)
        ]
        cursor.executemany("""
            INSERT INTO products (name, type, price, oldPrice, description, image, tags, rating, players, playTime, popularity) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, initial_products)

    cursor.execute("SELECT COUNT(*) FROM news")
    if cursor.fetchone()[0] == 0:
        initial_news = [
            ("Графік роботи на свята", "2026-05-18T10:30", "normal", "Оновлений розклад роботи нашого магазину під час святкових днів.", "Шановні клієнти! Повідомляємо, що з 20 по 22 травня наш магазин працюватиме за скороченим графіком: з 10:00 до 16:00. Відправка замовлень буде здійснюватись наступного робочого дня. Бажаємо гарних свят!"),
            ("Відкриття турніру з Catan", "2026-05-15T14:00", "important", "Реєстрація на щорічний турнір відкрита. Головний приз — 5000 грн!", "Запрошуємо всіх любителів стратегії Catan на наш щорічний турнір, який відбудеться 1 червня. Реєстрація вже відкрита на нашому сайті. Кількість місць обмежена (32 учасники). Внесок за участь — 200 грн. Переможець отримає сертифікат на 5000 грн на покупки в DiceHaven!")
        ]
        cursor.executemany("""
            INSERT INTO news (title, date, status, summary, content) 
            VALUES (?, ?, ?, ?, ?)
        """, initial_news)

    cursor.execute("SELECT COUNT(*) FROM gallery")
    if cursor.fetchone()[0] == 0:
        initial_gallery = [
            ("https://geekach.com.ua/content/uploads/images/nastolnaya-igra%281%29.jpg", "Турнір з Catan 2025"),
            ("https://geekach.com.ua/content/uploads/images/nastolnaya-igra%281%29.jpg", "Розпаковка Gloomhaven"),
            ("https://geekach.com.ua/content/uploads/images/nastolnaya-igra%281%29.jpg", "Вечірка з Вибуховими кошенятами"),
            ("https://geekach.com.ua/content/uploads/images/nastolnaya-igra%281%29.jpg", "Клуб любителів Ticket to Ride")
        ]
        cursor.executemany("""
            INSERT INTO gallery (image, title)
            VALUES (?, ?)
        """, initial_gallery)

    conn.commit()
    conn.close()

init_db()

# ── Pydantic Моделі ─────────────────────────────────────────────────────
class UserCreate(BaseModel):
    name: str
    email: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str
    
class ProductCreate(BaseModel):
    name: str
    type: str
    price: int
    oldPrice: Optional[int] = None
    description: str = ""
    image: str = ""
    tags: str = ""
    rating: float = 0.0
    players: str = ""
    playTime: str = ""

class CartItem(BaseModel):
    id: int
    qty: int

class NewsCreate(BaseModel):
    title: str
    date: str
    status: str
    summary: str
    content: str

class GalleryCreate(BaseModel):
    title: str
    image: str

class UserUpdate(BaseModel):
    name: str
    email: str

class UserPasswordUpdate(BaseModel):
    old_password: str
    new_password: str

# ── Застосунок ──────────────────────────────────────────────────────────
app = FastAPI(title="ЛР №4 — DiceHaven API")

# ── Dependency для JWT ──────────────────────────────────────────────────
def get_current_user(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid token")
    token = authorization.split(" ")[1]
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def require_admin(user: dict = Depends(get_current_user)):
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Not enough privileges")
    return user

# ── Роути: Авторизація ──────────────────────────────────────────────────
@app.post("/api/register")
def register(user: UserCreate, db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT id FROM users WHERE email = ?", (user.email,))
    if cursor.fetchone():
        raise HTTPException(status_code=400, detail="Email already registered")
        
    hashed_pass = get_password_hash(user.password)
    cursor.execute("INSERT INTO users (name, email, password) VALUES (?, ?, ?)", 
                   (user.name, user.email, hashed_pass))
    db.commit()
    return {"message": "User registered successfully"}

@app.post("/api/login")
def login(user: UserLogin, db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT id, name, email, password, role FROM users WHERE email = ?", (user.email,))
    db_user = cursor.fetchone()
    
    # Вимога: Не показувати конкретну помилку при авторизації
    if not db_user or not verify_password(user.password, db_user["password"]):
        raise HTTPException(status_code=401, detail="Невірний email або пароль")
        
    token_data = {
        "sub": db_user["email"],
        "id": db_user["id"],
        "name": db_user["name"],
        "role": db_user["role"],
        "exp": datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=7)
    }
    token = jwt.encode(token_data, SECRET_KEY, algorithm=ALGORITHM)
    return {"access_token": token, "token_type": "bearer", "user": {"name": db_user["name"], "role": db_user["role"]}}

@app.get("/api/me")
def get_me(user=Depends(get_current_user)):
    return user

@app.put("/api/users/me")
def update_me(user_update: UserUpdate, user=Depends(get_current_user), db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("UPDATE users SET name=?, email=? WHERE id=?", (user_update.name, user_update.email, user["id"]))
    db.commit()
    # We don't issue a new token here for simplicity, but in a real app we should
    return {"message": "Profile updated"}

@app.put("/api/users/me/password")
def update_password(pw_update: UserPasswordUpdate, user=Depends(get_current_user), db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT password FROM users WHERE id=?", (user["id"],))
    db_user = cursor.fetchone()
    
    if not verify_password(pw_update.old_password, db_user["password"]):
        raise HTTPException(status_code=400, detail="Невірний старий пароль")
        
    hashed_pass = get_password_hash(pw_update.new_password)
    cursor.execute("UPDATE users SET password=? WHERE id=?", (hashed_pass, user["id"]))
    db.commit()
    return {"message": "Password updated"}

# ── Роути: Товари (Products) ────────────────────────────────────────────
@app.get("/api/products")
def get_products(db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT * FROM products")
    products = [dict(row) for row in cursor.fetchall()]
    for p in products:
        p["tags"] = p["tags"].split(",") if p["tags"] else []
    return products

@app.post("/api/products")
def create_product(product: ProductCreate, admin=Depends(require_admin), db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("""
        INSERT INTO products (name, type, price, oldPrice, description, image, tags, rating, players, playTime)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (product.name, product.type, product.price, product.oldPrice, product.description, product.image, product.tags, product.rating, product.players, product.playTime))
    db.commit()
    return {"message": "Product created", "id": cursor.lastrowid}

@app.put("/api/products/{product_id}")
def update_product(product_id: int, product: ProductCreate, admin=Depends(require_admin), db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("""
        UPDATE products 
        SET name=?, type=?, price=?, oldPrice=?, description=?, image=?, tags=?, rating=?, players=?, playTime=?
        WHERE id=?
    """, (product.name, product.type, product.price, product.oldPrice, product.description, product.image, product.tags, product.rating, product.players, product.playTime, product_id))
    db.commit()
    return {"message": "Product updated"}

@app.delete("/api/products/{product_id}")
def delete_product(product_id: int, admin=Depends(require_admin), db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("DELETE FROM products WHERE id=?", (product_id,))
    db.commit()
    return {"message": "Product deleted"}

# ── Роути: Замовлення (Orders) ──────────────────────────────────────────
@app.post("/api/orders")
def create_order(cart_items: List[CartItem], user=Depends(get_current_user), db=Depends(get_db)):
    # Тут логіка обробки кошика. Збільшуємо popularity товарів
    cursor = db.cursor()
    total = 0
    for item in cart_items:
        # Для простоти item має містити product_id і qty
        pid = item.id
        qty = item.qty
        
        cursor.execute("SELECT price FROM products WHERE id=?", (pid,))
        row = cursor.fetchone()
        if row:
            total += row["price"] * qty
            # Збільшуємо популярність
            cursor.execute("UPDATE products SET popularity = popularity + ? WHERE id=?", (qty, pid))
            
    cursor.execute("INSERT INTO orders (user_id, total_price) VALUES (?, ?)", (user["id"], total))
    db.commit()
    return {"message": "Замовлення успішно створено!"}

@app.get("/api/orders/me")
def my_orders(user=Depends(get_current_user), db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC", (user["id"],))
    return [dict(row) for row in cursor.fetchall()]

# ── Роути: Новини (News) ────────────────────────────────────────────────
@app.get("/api/news")
def get_news(db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT * FROM news ORDER BY date DESC")
    return [dict(row) for row in cursor.fetchall()]

@app.post("/api/news")
def create_news(news: NewsCreate, admin=Depends(require_admin), db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("""
        INSERT INTO news (title, date, status, summary, content)
        VALUES (?, ?, ?, ?, ?)
    """, (news.title, news.date, news.status, news.summary, news.content))
    db.commit()
    return {"message": "News created"}

@app.put("/api/news/{news_id}")
def update_news(news_id: int, news: NewsCreate, admin=Depends(require_admin), db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("""
        UPDATE news 
        SET title=?, date=?, status=?, summary=?, content=?
        WHERE id=?
    """, (news.title, news.date, news.status, news.summary, news.content, news_id))
    db.commit()
    return {"message": "News updated"}

@app.delete("/api/news/{news_id}")
def delete_news(news_id: int, admin=Depends(require_admin), db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("DELETE FROM news WHERE id=?", (news_id,))
    db.commit()
    return {"message": "News deleted"}

# ── Роути: Галерея (Gallery) ────────────────────────────────────────────
@app.get("/api/gallery")
def get_gallery(db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT * FROM gallery")
    return [dict(row) for row in cursor.fetchall()]

@app.post("/api/gallery")
def create_gallery(item: GalleryCreate, admin=Depends(require_admin), db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("INSERT INTO gallery (title, image) VALUES (?, ?)", (item.title, item.image))
    db.commit()
    return {"message": "Gallery item created"}

@app.delete("/api/gallery/{item_id}")
def delete_gallery(item_id: int, admin=Depends(require_admin), db=Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("DELETE FROM gallery WHERE id=?", (item_id,))
    db.commit()
    return {"message": "Gallery item deleted"}

# ── Статичні файли (фронтенд) ───────────────────────────────────────────
app.mount("/", StaticFiles(directory=BASE_DIR, html=True), name="static")
