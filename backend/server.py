from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, BackgroundTasks
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
import random
import math
import hashlib
import secrets
from datetime import datetime, timezone, timedelta
import asyncio
from passlib.context import CryptContext

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Admin email
ADMIN_EMAIL = "kordugumm42@gmail.com"

# Bot names for AI players
BOT_NAMES = [
    "Barbaros", "Turgut Reis", "Oruç Reis", "Piri Reis", "Kemal Reis",
    "Murat Reis", "Salih Reis", "Hızır Reis", "Seydi Ali Reis", "Kılıç Ali Paşa",
    "Kaptan Drake", "Kara Sakal", "Henry Morgan", "Anne Bonny", "Calico Jack",
    "El Draque", "Red Beard", "Sea Wolf", "Storm Chaser", "Wave Rider",
    "Black Pearl", "Golden Hind", "Sea Serpent", "Thunder", "Poseidon",
    "Neptune", "Kraken", "Leviathan", "Triton", "Davy Jones"
]

# ==================== SHIP TYPES ====================
SHIP_TYPES = {
    "kadirga": {
        "name_tr": "Kadırga",
        "name_en": "Galley",
        "hull": 80,
        "max_hull": 80,
        "sails": 40,
        "cannons": 6,
        "cannon_damage": 10,
        "crew_capacity": 80,
        "cargo_capacity": 50,
        "speed": 15,
        "armor": 5,
        "price_gold": 0,
        "price_diamond": 0,
        "is_starter": True,
        "special_ability": "ram"  # Düşmana çarpma bonusu
    },
    "kalyon": {
        "name_tr": "Kalyon",
        "name_en": "Galleon",
        "hull": 150,
        "max_hull": 150,
        "sails": 60,
        "cannons": 20,
        "cannon_damage": 20,
        "crew_capacity": 100,
        "cargo_capacity": 200,
        "speed": 8,
        "armor": 15,
        "price_gold": 5000,
        "price_diamond": 50,
        "is_starter": False,
        "special_ability": "broadside"  # Çift ateş
    },
    "firkateyn": {
        "name_tr": "Fırkateyn",
        "name_en": "Frigate",
        "hull": 120,
        "max_hull": 120,
        "sails": 80,
        "cannons": 30,
        "cannon_damage": 25,
        "crew_capacity": 150,
        "cargo_capacity": 100,
        "speed": 12,
        "armor": 10,
        "price_gold": 10000,
        "price_diamond": 100,
        "is_starter": False,
        "special_ability": "speed_boost"  # Hız artışı
    },
    "korsan_gemisi": {
        "name_tr": "Korsan Gemisi",
        "name_en": "Pirate Ship",
        "hull": 200,
        "max_hull": 200,
        "sails": 100,
        "cannons": 40,
        "cannon_damage": 35,
        "crew_capacity": 200,
        "cargo_capacity": 300,
        "speed": 10,
        "armor": 20,
        "price_gold": 0,
        "price_diamond": 200,
        "is_starter": False,
        "is_premium": True,
        "special_ability": "plunder"  # Ekstra ganimet
    },
    "amiral_gemisi": {
        "name_tr": "Amiral Gemisi",
        "name_en": "Admiral Ship",
        "hull": 300,
        "max_hull": 300,
        "sails": 120,
        "cannons": 60,
        "cannon_damage": 50,
        "crew_capacity": 300,
        "cargo_capacity": 500,
        "speed": 8,
        "armor": 30,
        "price_gold": 0,
        "price_diamond": 500,
        "is_starter": False,
        "is_premium": True,
        "is_legendary": True,
        "special_ability": "flagship"  # Tüm statlar bonus
    }
}

# Upgrade costs and effects
UPGRADE_COSTS = {
    "hull": {"gold": 500, "wood": 30, "iron": 20, "effect": {"max_hull": 20, "hull": 20}},
    "sails": {"gold": 300, "wood": 20, "effect": {"sails": 10, "speed": 2}},
    "cannons": {"gold": 800, "iron": 40, "effect": {"cannons": 2, "cannon_damage": 5}},
    "armor": {"gold": 600, "iron": 50, "effect": {"armor": 5}},
    "cargo": {"gold": 400, "wood": 40, "effect": {"cargo_capacity": 50}},
    "crew_quarters": {"gold": 500, "wood": 30, "iron": 10, "effect": {"crew_capacity": 20}}
}

# ==================== MODELS ====================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: str
    name: str
    password_hash: Optional[str] = None
    picture: Optional[str] = None
    language: str = "tr"
    is_admin: bool = False
    is_verified: bool = False
    is_bot: bool = False
    auth_type: str = "email"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Ship(BaseModel):
    model_config = ConfigDict(extra="ignore")
    ship_id: str = Field(default_factory=lambda: f"ship_{uuid.uuid4().hex[:12]}")
    ship_type: str = "kadirga"
    name: str = "Kadırga"
    hull: int = 80
    max_hull: int = 80
    sails: int = 40
    cannons: int = 6
    cannon_damage: int = 10
    crew_capacity: int = 80
    cargo_capacity: int = 50
    speed: int = 15
    armor: int = 5
    skin: str = "default"

class CrewMember(BaseModel):
    model_config = ConfigDict(extra="ignore")
    crew_id: str = Field(default_factory=lambda: f"crew_{uuid.uuid4().hex[:8]}")
    name: str
    role: str
    skill: int = 1
    salary: int = 10
    morale: int = 100

class Warehouse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    level: int = 1
    capacity: int = 500
    items: Dict[str, int] = Field(default_factory=dict)

class DailyReward(BaseModel):
    model_config = ConfigDict(extra="ignore")
    last_claim: Optional[str] = None
    streak: int = 0

class Player(BaseModel):
    model_config = ConfigDict(extra="ignore")
    player_id: str
    user_id: str
    name: str
    gold: int = 1000
    diamonds: int = 10
    reputation: int = 0
    level: int = 1
    experience: int = 0
    alliance: Optional[str] = None
    ship: Ship = Field(default_factory=Ship)
    owned_ships: List[str] = Field(default_factory=lambda: ["kadirga"])
    crew: List[CrewMember] = Field(default_factory=list)
    inventory: Dict[str, int] = Field(default_factory=lambda: {"food": 50, "wood": 20, "iron": 10, "silk": 0, "spice": 0, "gems": 0})
    warehouse: Warehouse = Field(default_factory=Warehouse)
    position: Dict[str, float] = Field(default_factory=lambda: {"x": 500, "y": 400})
    rotation: float = 0
    battles_won: int = 0
    battles_lost: int = 0
    total_loot: int = 0
    is_bot: bool = False
    bot_difficulty: str = "normal"  # easy, normal, hard, legendary
    is_sailing: bool = False
    daily_reward: DailyReward = Field(default_factory=DailyReward)
    achievements: List[str] = Field(default_factory=list)
    last_active: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BattleResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    battle_id: str = Field(default_factory=lambda: f"battle_{uuid.uuid4().hex[:12]}")
    attacker_id: str
    defender_id: str
    defender_type: str = "npc"
    winner_id: str
    attacker_damage: int
    defender_damage: int
    loot: Dict[str, int]
    experience_gained: int
    battle_log: List[Dict] = Field(default_factory=list)
    sounds: List[str] = Field(default_factory=list)  # Sound effects to play
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ==================== REQUEST MODELS ====================

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    name: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UpgradeShipRequest(BaseModel):
    upgrade_type: str

class HireCrewRequest(BaseModel):
    role: str
    name: str

class TradeRequest(BaseModel):
    item: str
    quantity: int
    action: str

class AttackRequest(BaseModel):
    target_id: str
    target_type: str = "npc"

class MoveRequest(BaseModel):
    x: float
    y: float
    rotation: Optional[float] = None

class LanguageRequest(BaseModel):
    language: str

class BuyShipRequest(BaseModel):
    ship_type: str
    currency: str = "gold"

class SelectShipRequest(BaseModel):
    ship_type: str

class AdminGiftRequest(BaseModel):
    player_id: str
    gold: int = 0
    diamonds: int = 0
    ship_type: Optional[str] = None

class AdminBanRequest(BaseModel):
    player_id: str
    reason: str

class WarehouseUpgradeRequest(BaseModel):
    pass

class WarehouseTransferRequest(BaseModel):
    item: str
    quantity: int
    direction: str  # "to_warehouse" or "from_warehouse"

# ==================== AUTH HELPERS ====================

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def generate_session_token() -> str:
    return secrets.token_urlsafe(32)

async def get_current_user(request: Request) -> User:
    session_token = request.cookies.get("session_token")
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header[7:]
    
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    session = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    expires_at = session["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    return User(**user)

async def get_admin_user(request: Request) -> User:
    user = await get_current_user(request)
    if not user.is_admin and user.email != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# ==================== BOT AI SYSTEM ====================

async def create_bot_player(difficulty: str = "normal") -> Dict:
    """Create an AI bot player"""
    bot_name = random.choice(BOT_NAMES) + f"_{random.randint(100, 999)}"
    user_id = f"bot_{uuid.uuid4().hex[:12]}"
    
    # Difficulty settings
    difficulty_settings = {
        "easy": {"level_range": (1, 10), "gold_range": (500, 3000), "ship_types": ["kadirga"]},
        "normal": {"level_range": (5, 20), "gold_range": (2000, 10000), "ship_types": ["kadirga", "kalyon"]},
        "hard": {"level_range": (15, 35), "gold_range": (10000, 50000), "ship_types": ["kalyon", "firkateyn"]},
        "legendary": {"level_range": (30, 50), "gold_range": (50000, 200000), "ship_types": ["firkateyn", "korsan_gemisi", "amiral_gemisi"]}
    }
    
    settings = difficulty_settings.get(difficulty, difficulty_settings["normal"])
    level = random.randint(*settings["level_range"])
    ship_type = random.choice(settings["ship_types"])
    ship_info = SHIP_TYPES[ship_type]
    
    # Create bot user
    bot_user = {
        "user_id": user_id,
        "email": f"{bot_name.lower().replace(' ', '_')}@bot.game",
        "name": bot_name,
        "is_bot": True,
        "is_verified": True,
        "auth_type": "bot",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Create bot player with scaled stats
    scale = 1 + (level * 0.05)
    bot_player = {
        "player_id": f"player_{uuid.uuid4().hex[:12]}",
        "user_id": user_id,
        "name": bot_name,
        "gold": random.randint(*settings["gold_range"]),
        "diamonds": random.randint(0, level * 2),
        "reputation": random.randint(level * 5, level * 20),
        "level": level,
        "experience": random.randint(0, level * 100),
        "alliance": random.choice(["ottoman", "spanish", "venetian", None]),
        "ship": {
            "ship_id": f"ship_{uuid.uuid4().hex[:12]}",
            "ship_type": ship_type,
            "name": ship_info["name_tr"],
            "hull": int(ship_info["hull"] * scale),
            "max_hull": int(ship_info["max_hull"] * scale),
            "sails": int(ship_info["sails"] * scale),
            "cannons": int(ship_info["cannons"] * scale),
            "cannon_damage": int(ship_info["cannon_damage"] * scale),
            "crew_capacity": ship_info["crew_capacity"],
            "cargo_capacity": ship_info["cargo_capacity"],
            "speed": ship_info["speed"],
            "armor": ship_info.get("armor", 5),
            "skin": "default"
        },
        "owned_ships": [ship_type],
        "crew": [],
        "inventory": {
            "food": random.randint(20, 100),
            "wood": random.randint(10, 50),
            "iron": random.randint(5, 30),
            "silk": random.randint(0, 10),
            "spice": random.randint(0, 5),
            "gems": random.randint(0, 3)
        },
        "warehouse": {"level": 1, "capacity": 500, "items": {}},
        "position": {"x": random.randint(100, 700), "y": random.randint(100, 400)},
        "rotation": random.uniform(0, 360),
        "battles_won": random.randint(level, level * 5),
        "battles_lost": random.randint(0, level),
        "total_loot": random.randint(level * 100, level * 1000),
        "is_bot": True,
        "bot_difficulty": difficulty,
        "is_sailing": False,
        "daily_reward": {"last_claim": None, "streak": 0},
        "achievements": [],
        "last_active": datetime.now(timezone.utc).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(bot_user)
    await db.players.insert_one(bot_player)
    
    return bot_player

async def simulate_bot_activity():
    """Simulate bot player activities"""
    bots = await db.players.find({"is_bot": True}).to_list(100)
    
    for bot in bots:
        # Random chance to do something
        action = random.random()
        
        if action < 0.3:  # 30% chance to battle
            # Update stats slightly
            gold_change = random.randint(-100, 500)
            exp_change = random.randint(10, 50)
            rep_change = random.randint(-5, 15)
            
            new_gold = max(0, bot["gold"] + gold_change)
            new_exp = bot["experience"] + exp_change
            new_level = bot["level"]
            
            if new_exp >= new_level * 100:
                new_level += 1
                new_exp = 0
            
            new_rep = bot["reputation"] + rep_change
            
            # Random battle outcome
            if random.random() < 0.6:  # 60% win rate for bots
                battles_won = bot["battles_won"] + 1
                battles_lost = bot["battles_lost"]
                total_loot = bot["total_loot"] + max(0, gold_change)
            else:
                battles_won = bot["battles_won"]
                battles_lost = bot["battles_lost"] + 1
                total_loot = bot["total_loot"]
            
            await db.players.update_one(
                {"player_id": bot["player_id"]},
                {"$set": {
                    "gold": new_gold,
                    "experience": new_exp,
                    "level": new_level,
                    "reputation": new_rep,
                    "battles_won": battles_won,
                    "battles_lost": battles_lost,
                    "total_loot": total_loot,
                    "last_active": datetime.now(timezone.utc).isoformat()
                }}
            )
        
        elif action < 0.5:  # 20% chance to move
            new_x = max(50, min(750, bot["position"]["x"] + random.randint(-100, 100)))
            new_y = max(50, min(450, bot["position"]["y"] + random.randint(-100, 100)))
            
            await db.players.update_one(
                {"player_id": bot["player_id"]},
                {"$set": {
                    "position": {"x": new_x, "y": new_y},
                    "last_active": datetime.now(timezone.utc).isoformat()
                }}
            )

async def ensure_bots_exist():
    """Ensure there are enough bot players"""
    bot_count = await db.players.count_documents({"is_bot": True})
    
    if bot_count < 20:
        # Create bots of various difficulties
        for _ in range(5):
            await create_bot_player("easy")
        for _ in range(5):
            await create_bot_player("normal")
        for _ in range(5):
            await create_bot_player("hard")
        for _ in range(5):
            await create_bot_player("legendary")
        logger.info("Created 20 bot players")

# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/register")
async def register(req: RegisterRequest, response: Response, background_tasks: BackgroundTasks):
    existing = await db.users.find_one({"email": req.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    is_admin = req.email == ADMIN_EMAIL
    
    user_data = {
        "user_id": user_id,
        "email": req.email,
        "name": req.name,
        "password_hash": hash_password(req.password),
        "is_admin": is_admin,
        "is_verified": True,
        "is_bot": False,
        "auth_type": "email",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_data)
    
    player_data = {
        "player_id": f"player_{uuid.uuid4().hex[:12]}",
        "user_id": user_id,
        "name": req.name,
        "gold": 1000,
        "diamonds": 10,
        "reputation": 0,
        "level": 1,
        "experience": 0,
        "alliance": None,
        "ship": Ship().model_dump(),
        "owned_ships": ["kadirga"],
        "crew": [],
        "inventory": {"food": 50, "wood": 20, "iron": 10, "silk": 0, "spice": 0, "gems": 0},
        "warehouse": {"level": 1, "capacity": 500, "items": {}},
        "position": {"x": 500, "y": 400},
        "rotation": 0,
        "battles_won": 0,
        "battles_lost": 0,
        "total_loot": 0,
        "is_bot": False,
        "is_sailing": False,
        "daily_reward": {"last_claim": None, "streak": 0},
        "achievements": [],
        "last_active": datetime.now(timezone.utc).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.players.insert_one(player_data)
    
    # Ensure bots exist
    background_tasks.add_task(ensure_bots_exist)
    
    session_token = generate_session_token()
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    
    session_data = {
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.user_sessions.insert_one(session_data)
    
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7 * 24 * 60 * 60
    )
    
    return {
        "user": {"user_id": user_id, "email": req.email, "name": req.name, "is_admin": is_admin},
        "message": "Registration successful"
    }

@api_router.post("/auth/login")
async def login(req: LoginRequest, response: Response, background_tasks: BackgroundTasks):
    user = await db.users.find_one({"email": req.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not user.get("password_hash"):
        raise HTTPException(status_code=401, detail="Invalid login method")
    
    if not verify_password(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    session_token = generate_session_token()
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    
    await db.user_sessions.delete_many({"user_id": user["user_id"]})
    
    session_data = {
        "user_id": user["user_id"],
        "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.user_sessions.insert_one(session_data)
    
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7 * 24 * 60 * 60
    )
    
    # Ensure bots exist and simulate activity
    background_tasks.add_task(ensure_bots_exist)
    background_tasks.add_task(simulate_bot_activity)
    
    return {
        "user": {
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user["name"],
            "is_admin": user.get("is_admin", False)
        },
        "message": "Login successful"
    }

@api_router.get("/auth/me")
async def get_me(user: User = Depends(get_current_user)):
    user_dict = user.model_dump()
    user_dict.pop("password_hash", None)
    return user_dict

@api_router.post("/auth/logout")
async def logout(response: Response, user: User = Depends(get_current_user)):
    await db.user_sessions.delete_many({"user_id": user.user_id})
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out successfully"}

@api_router.put("/auth/language")
async def update_language(req: LanguageRequest, user: User = Depends(get_current_user)):
    await db.users.update_one({"user_id": user.user_id}, {"$set": {"language": req.language}})
    return {"message": "Language updated", "language": req.language}

# ==================== PLAYER ENDPOINTS ====================

@api_router.get("/player")
async def get_player(user: User = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    # Update last active
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"last_active": datetime.now(timezone.utc).isoformat()}}
    )
    
    return player

@api_router.get("/player/{player_id}")
async def get_player_by_id(player_id: str):
    player = await db.players.find_one({"player_id": player_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    return {
        "player_id": player["player_id"],
        "name": player["name"],
        "level": player["level"],
        "reputation": player["reputation"],
        "alliance": player.get("alliance"),
        "ship": player["ship"],
        "is_bot": player.get("is_bot", False)
    }

@api_router.post("/player/claim-daily")
async def claim_daily_reward(user: User = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    daily = player.get("daily_reward", {"last_claim": None, "streak": 0})
    now = datetime.now(timezone.utc)
    
    if daily["last_claim"]:
        last_claim = datetime.fromisoformat(daily["last_claim"])
        if last_claim.tzinfo is None:
            last_claim = last_claim.replace(tzinfo=timezone.utc)
        
        hours_since = (now - last_claim).total_seconds() / 3600
        
        if hours_since < 20:  # Must wait at least 20 hours
            raise HTTPException(status_code=400, detail="Daily reward not ready yet")
        
        if hours_since > 48:  # Reset streak if more than 48 hours
            daily["streak"] = 0
    
    # Calculate rewards based on streak
    streak = daily["streak"] + 1
    base_gold = 100
    base_diamonds = 1
    
    gold_reward = base_gold * streak
    diamond_reward = base_diamonds if streak % 7 == 0 else 0  # Diamond every 7 days
    
    # Bonus items
    bonus_items = {}
    if streak >= 3:
        bonus_items["food"] = 20
    if streak >= 5:
        bonus_items["wood"] = 10
    if streak >= 7:
        bonus_items["iron"] = 5
    
    new_gold = player["gold"] + gold_reward
    new_diamonds = player["diamonds"] + diamond_reward
    new_inventory = player["inventory"].copy()
    for item, qty in bonus_items.items():
        new_inventory[item] = new_inventory.get(item, 0) + qty
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {
            "gold": new_gold,
            "diamonds": new_diamonds,
            "inventory": new_inventory,
            "daily_reward": {
                "last_claim": now.isoformat(),
                "streak": streak
            }
        }}
    )
    
    return {
        "gold": gold_reward,
        "diamonds": diamond_reward,
        "bonus_items": bonus_items,
        "streak": streak,
        "next_claim_hours": 20
    }

@api_router.post("/player/move")
async def move_player(req: MoveRequest, user: User = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    current_x = player["position"]["x"]
    current_y = player["position"]["y"]
    distance = math.sqrt((req.x - current_x) ** 2 + (req.y - current_y) ** 2)
    
    food_cost = max(1, int(distance / 100))
    if player["inventory"].get("food", 0) < food_cost:
        raise HTTPException(status_code=400, detail="Not enough food for journey")
    
    new_inventory = player["inventory"].copy()
    new_inventory["food"] = new_inventory.get("food", 0) - food_cost
    
    update_data = {
        "position": {"x": req.x, "y": req.y},
        "inventory": new_inventory,
        "is_sailing": True
    }
    
    if req.rotation is not None:
        update_data["rotation"] = req.rotation
    
    await db.players.update_one({"user_id": user.user_id}, {"$set": update_data})
    
    # Check for events
    event = None
    for loc in LOCATIONS:
        if abs(loc["x"] - req.x) < 30 and abs(loc["y"] - req.y) < 30:
            event = {"type": "arrived", "location": loc}
            break
    
    if event is None and random.random() < 0.2:
        enemy = generate_enemy(player["level"])
        event = {"type": "encounter", "enemy": enemy}
    
    return {
        "position": {"x": req.x, "y": req.y},
        "food_consumed": food_cost,
        "event": event
    }

# ==================== SHIP ENDPOINTS ====================

@api_router.get("/ships/types")
async def get_ship_types():
    return SHIP_TYPES

@api_router.get("/ships/upgrades")
async def get_upgrade_costs():
    return UPGRADE_COSTS

@api_router.post("/ship/upgrade")
async def upgrade_ship(req: UpgradeShipRequest, user: User = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    if req.upgrade_type not in UPGRADE_COSTS:
        raise HTTPException(status_code=400, detail="Invalid upgrade type")
    
    cost = UPGRADE_COSTS[req.upgrade_type]
    
    if player["gold"] < cost.get("gold", 0):
        raise HTTPException(status_code=400, detail="Not enough gold")
    for resource, amount in cost.items():
        if resource not in ["gold", "effect"] and player["inventory"].get(resource, 0) < amount:
            raise HTTPException(status_code=400, detail=f"Not enough {resource}")
    
    ship = player["ship"]
    for stat, value in cost["effect"].items():
        ship[stat] = ship.get(stat, 0) + value
    
    new_gold = player["gold"] - cost.get("gold", 0)
    new_inventory = player["inventory"].copy()
    for resource, amount in cost.items():
        if resource not in ["gold", "effect"]:
            new_inventory[resource] = new_inventory.get(resource, 0) - amount
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"ship": ship, "gold": new_gold, "inventory": new_inventory}}
    )
    
    return {"message": "Ship upgraded", "ship": ship, "gold": new_gold, "inventory": new_inventory}

@api_router.post("/ship/repair")
async def repair_ship(user: User = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    ship = player["ship"]
    damage = ship["max_hull"] - ship["hull"]
    
    if damage == 0:
        return {"message": "Ship is already at full health", "ship": ship, "gold": player["gold"]}
    
    repair_cost = max(10, damage * 2)
    wood_cost = max(1, damage // 10)
    
    if player["gold"] < repair_cost:
        raise HTTPException(status_code=400, detail=f"Not enough gold. Need {repair_cost} gold")
    if player["inventory"].get("wood", 0) < wood_cost:
        raise HTTPException(status_code=400, detail=f"Not enough wood. Need {wood_cost} wood")
    
    ship["hull"] = ship["max_hull"]
    new_gold = player["gold"] - repair_cost
    new_inventory = player["inventory"].copy()
    new_inventory["wood"] = new_inventory.get("wood", 0) - wood_cost
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"ship": ship, "gold": new_gold, "inventory": new_inventory}}
    )
    
    return {"message": "Ship repaired", "ship": ship, "gold": new_gold, "repair_cost": repair_cost, "wood_cost": wood_cost}

@api_router.post("/ship/speed-repair")
async def speed_repair(user: User = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    ship = player["ship"]
    if ship["hull"] == ship["max_hull"]:
        return {"message": "Ship is already at full health", "ship": ship}
    
    diamond_cost = 5
    if player["diamonds"] < diamond_cost:
        raise HTTPException(status_code=400, detail="Not enough diamonds")
    
    ship["hull"] = ship["max_hull"]
    new_diamonds = player["diamonds"] - diamond_cost
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"ship": ship, "diamonds": new_diamonds}}
    )
    
    return {"message": "Ship instantly repaired", "ship": ship, "diamonds": new_diamonds}

@api_router.post("/ship/buy")
async def buy_ship(req: BuyShipRequest, user: User = Depends(get_current_user)):
    if req.ship_type not in SHIP_TYPES:
        raise HTTPException(status_code=400, detail="Invalid ship type")
    
    ship_info = SHIP_TYPES[req.ship_type]
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    if req.ship_type in player.get("owned_ships", []):
        raise HTTPException(status_code=400, detail="You already own this ship")
    
    if req.currency == "gold":
        if ship_info["price_gold"] == 0:
            raise HTTPException(status_code=400, detail="This ship can only be bought with diamonds")
        if player["gold"] < ship_info["price_gold"]:
            raise HTTPException(status_code=400, detail="Not enough gold")
        new_gold = player["gold"] - ship_info["price_gold"]
        new_diamonds = player["diamonds"]
    else:
        if player["diamonds"] < ship_info["price_diamond"]:
            raise HTTPException(status_code=400, detail="Not enough diamonds")
        new_gold = player["gold"]
        new_diamonds = player["diamonds"] - ship_info["price_diamond"]
    
    owned_ships = player.get("owned_ships", []) + [req.ship_type]
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"gold": new_gold, "diamonds": new_diamonds, "owned_ships": owned_ships}}
    )
    
    return {"message": "Ship purchased", "ship_type": req.ship_type, "gold": new_gold, "diamonds": new_diamonds}

@api_router.post("/ship/select")
async def select_ship(req: SelectShipRequest, user: User = Depends(get_current_user)):
    if req.ship_type not in SHIP_TYPES:
        raise HTTPException(status_code=400, detail="Invalid ship type")
    
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    if req.ship_type not in player.get("owned_ships", []):
        raise HTTPException(status_code=400, detail="You don't own this ship")
    
    ship_info = SHIP_TYPES[req.ship_type]
    new_ship = {
        "ship_id": f"ship_{uuid.uuid4().hex[:12]}",
        "ship_type": req.ship_type,
        "name": ship_info["name_tr"],
        "hull": ship_info["hull"],
        "max_hull": ship_info["max_hull"],
        "sails": ship_info["sails"],
        "cannons": ship_info["cannons"],
        "cannon_damage": ship_info["cannon_damage"],
        "crew_capacity": ship_info["crew_capacity"],
        "cargo_capacity": ship_info["cargo_capacity"],
        "speed": ship_info["speed"],
        "armor": ship_info.get("armor", 5),
        "skin": "default"
    }
    
    await db.players.update_one({"user_id": user.user_id}, {"$set": {"ship": new_ship}})
    
    return {"message": "Ship selected", "ship": new_ship}

# ==================== WAREHOUSE ENDPOINTS ====================

@api_router.post("/warehouse/upgrade")
async def upgrade_warehouse(user: User = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    warehouse = player.get("warehouse", {"level": 1, "capacity": 500, "items": {}})
    current_level = warehouse.get("level", 1)
    
    upgrade_cost = current_level * 1000
    diamond_cost = current_level * 10
    
    if player["gold"] < upgrade_cost:
        raise HTTPException(status_code=400, detail=f"Not enough gold. Need {upgrade_cost}")
    
    new_level = current_level + 1
    new_capacity = 500 * new_level
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {
            "warehouse.level": new_level,
            "warehouse.capacity": new_capacity,
            "gold": player["gold"] - upgrade_cost
        }}
    )
    
    return {
        "message": "Warehouse upgraded",
        "level": new_level,
        "capacity": new_capacity,
        "gold": player["gold"] - upgrade_cost
    }

@api_router.post("/warehouse/transfer")
async def transfer_warehouse(req: WarehouseTransferRequest, user: User = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    warehouse = player.get("warehouse", {"level": 1, "capacity": 500, "items": {}})
    inventory = player["inventory"]
    warehouse_items = warehouse.get("items", {})
    
    if req.direction == "to_warehouse":
        if inventory.get(req.item, 0) < req.quantity:
            raise HTTPException(status_code=400, detail="Not enough items in inventory")
        
        current_total = sum(warehouse_items.values())
        if current_total + req.quantity > warehouse["capacity"]:
            raise HTTPException(status_code=400, detail="Warehouse is full")
        
        inventory[req.item] = inventory.get(req.item, 0) - req.quantity
        warehouse_items[req.item] = warehouse_items.get(req.item, 0) + req.quantity
    else:
        if warehouse_items.get(req.item, 0) < req.quantity:
            raise HTTPException(status_code=400, detail="Not enough items in warehouse")
        
        current_cargo = sum(inventory.values())
        if current_cargo + req.quantity > player["ship"]["cargo_capacity"]:
            raise HTTPException(status_code=400, detail="Ship cargo is full")
        
        warehouse_items[req.item] = warehouse_items.get(req.item, 0) - req.quantity
        inventory[req.item] = inventory.get(req.item, 0) + req.quantity
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"inventory": inventory, "warehouse.items": warehouse_items}}
    )
    
    return {"inventory": inventory, "warehouse_items": warehouse_items}

# ==================== CREW ENDPOINTS ====================

@api_router.post("/crew/hire")
async def hire_crew(req: HireCrewRequest, user: User = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    if len(player["crew"]) >= player["ship"]["crew_capacity"]:
        raise HTTPException(status_code=400, detail="Crew is full")
    
    hire_costs = {"topcu": 200, "dumenci": 150, "tamirci": 180, "savasci": 250}
    cost = hire_costs.get(req.role, 150)
    
    if player["gold"] < cost:
        raise HTTPException(status_code=400, detail="Not enough gold")
    
    crew_member = {
        "crew_id": f"crew_{uuid.uuid4().hex[:8]}",
        "name": req.name,
        "role": req.role,
        "skill": random.randint(1, 5),
        "salary": 10,
        "morale": 100
    }
    
    new_crew = player["crew"] + [crew_member]
    new_gold = player["gold"] - cost
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"crew": new_crew, "gold": new_gold}}
    )
    
    return {"message": "Crew hired", "crew_member": crew_member, "gold": new_gold}

@api_router.delete("/crew/{crew_id}")
async def fire_crew(crew_id: str, user: User = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    new_crew = [c for c in player["crew"] if c["crew_id"] != crew_id]
    
    await db.players.update_one({"user_id": user.user_id}, {"$set": {"crew": new_crew}})
    
    return {"message": "Crew member dismissed", "crew": new_crew}

# ==================== BATTLE SYSTEM ====================

def generate_enemy(player_level: int, is_boss: bool = False) -> Dict:
    enemy_types = [
        {"name": "Korsan Teknesi", "name_en": "Pirate Boat", "level_mod": -1, "loot_mod": 0.8},
        {"name": "Ticaret Gemisi", "name_en": "Merchant Ship", "level_mod": 0, "loot_mod": 1.5},
        {"name": "Savaş Kalyonu", "name_en": "War Galleon", "level_mod": 1, "loot_mod": 1.2},
        {"name": "Kraliyet Gemisi", "name_en": "Royal Ship", "level_mod": 2, "loot_mod": 2.0},
    ]
    
    if is_boss:
        enemy_info = {"name": "Deniz Canavarı", "name_en": "Sea Monster", "level_mod": 5, "loot_mod": 5.0}
    else:
        enemy_info = random.choice(enemy_types)
    
    enemy_level = max(1, player_level + enemy_info["level_mod"] + random.randint(-1, 1))
    
    return {
        "enemy_id": f"enemy_{uuid.uuid4().hex[:12]}",
        "name": enemy_info["name"],
        "name_en": enemy_info["name_en"],
        "hull": 50 + enemy_level * 20,
        "max_hull": 50 + enemy_level * 20,
        "cannons": 4 + enemy_level * 2,
        "cannon_damage": 8 + enemy_level * 3,
        "armor": 2 + enemy_level,
        "speed": 8 + enemy_level,
        "level": enemy_level,
        "loot_multiplier": enemy_info["loot_mod"],
        "is_boss": is_boss,
        "position": {"x": random.randint(100, 700), "y": random.randint(100, 400)}
    }

@api_router.get("/battle/enemies")
async def get_nearby_enemies(user: User = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    num_enemies = random.randint(3, 5)
    enemies = [generate_enemy(player["level"]) for _ in range(num_enemies)]
    
    if random.random() < 0.1:
        enemies.append(generate_enemy(player["level"], is_boss=True))
    
    return enemies

@api_router.post("/battle/npc")
async def battle_npc(background_tasks: BackgroundTasks, user: User = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    if player["ship"]["hull"] <= 0:
        raise HTTPException(status_code=400, detail="Ship is destroyed, repair first")
    
    enemy = generate_enemy(player["level"])
    
    # Battle simulation with sound effects
    battle_log = []
    sounds = []
    
    player_hull = player["ship"]["hull"]
    enemy_hull = enemy["hull"]
    
    player_damage = player["ship"]["cannon_damage"] * player["ship"]["cannons"]
    player_armor = player["ship"].get("armor", 5)
    crew_bonus = sum(c["skill"] for c in player["crew"] if c["role"] == "topcu") * 5
    player_damage += crew_bonus
    
    enemy_damage = enemy["cannon_damage"] * enemy["cannons"]
    enemy_armor = enemy.get("armor", 2)
    
    round_num = 0
    while player_hull > 0 and enemy_hull > 0 and round_num < 10:
        round_num += 1
        
        # Player attacks
        player_hit = max(1, player_damage - enemy_armor + random.randint(-20, 20))
        enemy_hull -= player_hit
        sounds.append("cannon_fire")
        battle_log.append({
            "round": round_num,
            "attacker": "player",
            "damage": player_hit,
            "target_hull": max(0, enemy_hull),
            "sound": "cannon_fire"
        })
        
        if enemy_hull <= 0:
            sounds.append("explosion")
            break
        
        # Enemy attacks
        enemy_hit = max(1, enemy_damage - player_armor + random.randint(-10, 10))
        player_hull -= enemy_hit
        sounds.append("cannon_hit")
        battle_log.append({
            "round": round_num,
            "attacker": "enemy",
            "damage": enemy_hit,
            "target_hull": max(0, player_hull),
            "sound": "cannon_hit"
        })
    
    player_hull = max(0, player_hull)
    enemy_hull = max(0, enemy_hull)
    
    won = enemy_hull <= 0 and player_hull > 0
    
    if won:
        sounds.append("victory")
    else:
        sounds.append("defeat")
    
    # Calculate rewards
    experience = int(50 * enemy["level"] * enemy["loot_multiplier"]) if won else 10
    loot = {}
    
    if won:
        base_gold = int(random.randint(100, 300) * enemy["level"] * enemy["loot_multiplier"])
        loot = {
            "gold": base_gold,
            "wood": random.randint(5, 15),
            "iron": random.randint(3, 10),
            "food": random.randint(10, 30)
        }
        if random.random() < 0.2:
            loot["silk"] = random.randint(1, 5)
        if random.random() < 0.1:
            loot["spice"] = random.randint(1, 3)
        if random.random() < 0.05:
            loot["gems"] = random.randint(1, 2)
        if enemy.get("is_boss") or random.random() < 0.02:
            loot["diamonds"] = random.randint(1, 3) if enemy.get("is_boss") else 1
    
    # Update player
    new_experience = player["experience"] + experience
    new_level = player["level"]
    level_up = False
    if new_experience >= new_level * 100:
        new_level += 1
        new_experience = 0
        level_up = True
    
    new_inventory = player["inventory"].copy()
    new_gold = player["gold"]
    new_diamonds = player["diamonds"]
    
    for item, amount in loot.items():
        if item == "gold":
            new_gold += amount
        elif item == "diamonds":
            new_diamonds += amount
        else:
            new_inventory[item] = new_inventory.get(item, 0) + amount
    
    ship = player["ship"]
    ship["hull"] = player_hull
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {
            "ship": ship,
            "gold": new_gold,
            "diamonds": new_diamonds,
            "inventory": new_inventory,
            "experience": new_experience,
            "level": new_level,
            "reputation": player["reputation"] + (10 if won else -5),
            "battles_won": player["battles_won"] + (1 if won else 0),
            "battles_lost": player["battles_lost"] + (0 if won else 1),
            "total_loot": player["total_loot"] + loot.get("gold", 0)
        }}
    )
    
    # Simulate bot activity in background
    background_tasks.add_task(simulate_bot_activity)
    
    return {
        "victory": won,
        "enemy": enemy,
        "rounds": round_num,
        "battle_log": battle_log,
        "sounds": sounds,
        "player_damage_taken": player["ship"]["hull"] - player_hull,
        "enemy_damage_taken": enemy["max_hull"] - enemy_hull,
        "loot": loot,
        "experience": experience,
        "level_up": level_up,
        "new_level": new_level,
        "ship_hull": player_hull
    }

@api_router.post("/battle/pvp")
async def battle_pvp(req: AttackRequest, background_tasks: BackgroundTasks, user: User = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    target = await db.players.find_one({"player_id": req.target_id}, {"_id": 0})
    if not target:
        raise HTTPException(status_code=404, detail="Target player not found")
    
    if target["user_id"] == user.user_id:
        raise HTTPException(status_code=400, detail="Cannot attack yourself")
    
    if player["ship"]["hull"] <= 0:
        raise HTTPException(status_code=400, detail="Your ship is destroyed")
    
    # Battle simulation
    battle_log = []
    sounds = []
    
    player_hull = player["ship"]["hull"]
    target_hull = target["ship"]["hull"]
    
    player_power = player["ship"]["cannon_damage"] * player["ship"]["cannons"]
    player_power += sum(c["skill"] for c in player["crew"] if c["role"] == "topcu") * 5
    player_armor = player["ship"].get("armor", 5)
    
    target_power = target["ship"]["cannon_damage"] * target["ship"]["cannons"]
    target_power += sum(c["skill"] for c in target.get("crew", []) if c["role"] == "topcu") * 5
    target_armor = target["ship"].get("armor", 5)
    
    round_num = 0
    while player_hull > 0 and target_hull > 0 and round_num < 10:
        round_num += 1
        
        player_hit = max(1, player_power - target_armor + random.randint(-30, 30))
        target_hull -= player_hit
        sounds.append("cannon_fire")
        battle_log.append({"round": round_num, "attacker": "player", "damage": player_hit, "sound": "cannon_fire"})
        
        if target_hull <= 0:
            sounds.append("explosion")
            break
        
        target_hit = max(1, target_power - player_armor + random.randint(-30, 30))
        player_hull -= target_hit
        sounds.append("cannon_hit")
        battle_log.append({"round": round_num, "attacker": "target", "damage": target_hit, "sound": "cannon_hit"})
    
    player_hull = max(0, player_hull)
    target_hull = max(0, target_hull)
    
    won = target_hull <= 0 or (player_hull > 0 and player_hull > target_hull)
    
    sounds.append("victory" if won else "defeat")
    
    loot = {}
    if won:
        stolen_gold = min(target["gold"] // 4, 500)
        loot["gold"] = stolen_gold
        
        await db.players.update_one(
            {"player_id": req.target_id},
            {"$set": {
                "ship.hull": target_hull,
                "gold": target["gold"] - stolen_gold,
                "reputation": target["reputation"] - 15,
                "battles_lost": target["battles_lost"] + 1
            }}
        )
    else:
        await db.players.update_one(
            {"player_id": req.target_id},
            {"$set": {
                "ship.hull": target_hull,
                "reputation": target["reputation"] + 10,
                "battles_won": target["battles_won"] + 1
            }}
        )
    
    ship = player["ship"]
    ship["hull"] = player_hull
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {
            "ship": ship,
            "gold": player["gold"] + loot.get("gold", 0),
            "reputation": player["reputation"] + (20 if won else -10),
            "battles_won": player["battles_won"] + (1 if won else 0),
            "battles_lost": player["battles_lost"] + (0 if won else 1),
            "total_loot": player["total_loot"] + loot.get("gold", 0)
        }}
    )
    
    background_tasks.add_task(simulate_bot_activity)
    
    return {
        "victory": won,
        "rounds": round_num,
        "battle_log": battle_log,
        "sounds": sounds,
        "your_damage": player["ship"]["hull"] - player_hull,
        "enemy_damage": target["ship"]["hull"] - target_hull,
        "loot": loot,
        "your_hull": player_hull,
        "enemy_name": target["name"],
        "is_bot": target.get("is_bot", False)
    }

@api_router.get("/battle/pvp-targets")
async def get_pvp_targets(user: User = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    min_level = max(1, player["level"] - 3)
    max_level = player["level"] + 3
    
    # Get both real players and bots
    targets = await db.players.find(
        {
            "user_id": {"$ne": user.user_id},
            "level": {"$gte": min_level, "$lte": max_level},
            "ship.hull": {"$gt": 0}
        },
        {"_id": 0, "player_id": 1, "name": 1, "level": 1, "reputation": 1, "alliance": 1, "ship": 1, "is_bot": 1, "bot_difficulty": 1}
    ).limit(15).to_list(15)
    
    return targets

# ==================== MAP ENDPOINTS ====================

LOCATIONS = [
    {"location_id": "istanbul", "name": "İstanbul", "name_en": "Istanbul", "type": "port", "x": 700, "y": 150, "alliance": "ottoman"},
    {"location_id": "izmir", "name": "İzmir", "name_en": "Izmir", "type": "port", "x": 550, "y": 250, "alliance": "ottoman"},
    {"location_id": "algiers", "name": "Cezayir", "name_en": "Algiers", "type": "port", "x": 150, "y": 350, "alliance": "ottoman"},
    {"location_id": "tunis", "name": "Tunus", "name_en": "Tunis", "type": "port", "x": 280, "y": 380, "alliance": "ottoman"},
    {"location_id": "barcelona", "name": "Barselona", "name_en": "Barcelona", "type": "port", "x": 100, "y": 200, "alliance": "spanish"},
    {"location_id": "valencia", "name": "Valensiya", "name_en": "Valencia", "type": "port", "x": 50, "y": 280, "alliance": "spanish"},
    {"location_id": "naples", "name": "Napoli", "name_en": "Naples", "type": "port", "x": 380, "y": 280, "alliance": "spanish"},
    {"location_id": "venice", "name": "Venedik", "name_en": "Venice", "type": "port", "x": 350, "y": 150, "alliance": "venetian"},
    {"location_id": "crete", "name": "Girit", "name_en": "Crete", "type": "island", "x": 550, "y": 400, "alliance": "venetian"},
    {"location_id": "cyprus", "name": "Kıbrıs", "name_en": "Cyprus", "type": "island", "x": 680, "y": 380, "alliance": "ottoman"},
    {"location_id": "rhodes", "name": "Rodos", "name_en": "Rhodes", "type": "island", "x": 600, "y": 350, "alliance": "independent"},
    {"location_id": "malta", "name": "Malta", "name_en": "Malta", "type": "island", "x": 360, "y": 420, "alliance": "independent"},
    {"location_id": "corsica", "name": "Korsika", "name_en": "Corsica", "type": "island", "x": 260, "y": 220, "alliance": "independent"},
    {"location_id": "sicily", "name": "Sicilya", "name_en": "Sicily", "type": "island", "x": 360, "y": 350, "alliance": "spanish"},
    {"location_id": "danger_zone_1", "name": "Fırtına Bölgesi", "name_en": "Storm Zone", "type": "danger_zone", "x": 450, "y": 300, "alliance": None},
]

@api_router.get("/map/locations")
async def get_locations():
    locations = []
    for loc in LOCATIONS:
        loc_copy = loc.copy()
        if loc["type"] == "port":
            loc_copy["market_prices"] = {
                "food": random.randint(5, 15),
                "wood": random.randint(10, 25),
                "iron": random.randint(20, 40),
                "silk": random.randint(50, 100),
                "spice": random.randint(80, 150),
                "gems": random.randint(200, 400)
            }
        locations.append(loc_copy)
    return locations

# ==================== MARKET ENDPOINTS ====================

@api_router.post("/market/trade")
async def trade(req: TradeRequest, user: User = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    base_prices = {"food": 10, "wood": 20, "iron": 35, "silk": 75, "spice": 120, "gems": 300}
    
    if req.item not in base_prices:
        raise HTTPException(status_code=400, detail="Invalid item")
    
    price = base_prices[req.item]
    new_inventory = player["inventory"].copy()
    new_gold = player["gold"]
    
    if req.action == "buy":
        total_cost = price * req.quantity
        if new_gold < total_cost:
            raise HTTPException(status_code=400, detail="Not enough gold")
        
        current_cargo = sum(new_inventory.values())
        if current_cargo + req.quantity > player["ship"]["cargo_capacity"]:
            raise HTTPException(status_code=400, detail="Not enough cargo space")
        
        new_gold -= total_cost
        new_inventory[req.item] = new_inventory.get(req.item, 0) + req.quantity
        
    elif req.action == "sell":
        if new_inventory.get(req.item, 0) < req.quantity:
            raise HTTPException(status_code=400, detail="Not enough items to sell")
        
        total_value = int(price * 0.7 * req.quantity)
        new_gold += total_value
        new_inventory[req.item] = new_inventory.get(req.item, 0) - req.quantity
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"gold": new_gold, "inventory": new_inventory}}
    )
    
    return {"gold": new_gold, "inventory": new_inventory}

# ==================== LEADERBOARD ====================

@api_router.get("/leaderboard")
async def get_leaderboard(sort_by: str = "reputation", limit: int = 50):
    valid_sorts = ["reputation", "level", "battles_won", "total_loot", "diamonds"]
    if sort_by not in valid_sorts:
        sort_by = "reputation"
    
    # Include both real players and bots
    players = await db.players.find(
        {},
        {"_id": 0, "player_id": 1, "name": 1, "reputation": 1, "level": 1, "battles_won": 1, "total_loot": 1, "alliance": 1, "diamonds": 1, "is_bot": 1}
    ).sort(sort_by, -1).limit(limit).to_list(limit)
    
    return players

# ==================== ALLIANCE ====================

@api_router.post("/alliance/join/{alliance}")
async def join_alliance(alliance: str, user: User = Depends(get_current_user)):
    valid_alliances = ["ottoman", "spanish", "venetian", "independent"]
    if alliance not in valid_alliances:
        raise HTTPException(status_code=400, detail="Invalid alliance")
    
    await db.players.update_one({"user_id": user.user_id}, {"$set": {"alliance": alliance}})
    
    return {"message": f"Joined {alliance} alliance", "alliance": alliance}

# ==================== ADMIN ENDPOINTS ====================

@api_router.get("/admin/stats")
async def get_admin_stats(user: User = Depends(get_admin_user)):
    total_users = await db.users.count_documents({"is_bot": {"$ne": True}})
    total_bots = await db.users.count_documents({"is_bot": True})
    total_players = await db.players.count_documents({})
    total_battles = await db.battles.count_documents({})
    
    top_players = await db.players.find(
        {},
        {"_id": 0, "player_id": 1, "name": 1, "level": 1, "gold": 1, "diamonds": 1, "reputation": 1, "is_bot": 1}
    ).sort("reputation", -1).limit(10).to_list(10)
    
    recent_users = await db.users.find(
        {"is_bot": {"$ne": True}},
        {"_id": 0, "user_id": 1, "email": 1, "name": 1, "created_at": 1}
    ).sort("created_at", -1).limit(10).to_list(10)
    
    return {
        "total_users": total_users,
        "total_bots": total_bots,
        "total_players": total_players,
        "total_battles": total_battles,
        "top_players": top_players,
        "recent_users": recent_users
    }

@api_router.get("/admin/players")
async def get_all_players(user: User = Depends(get_admin_user), skip: int = 0, limit: int = 50, include_bots: bool = True):
    query = {} if include_bots else {"is_bot": {"$ne": True}}
    
    players = await db.players.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    total = await db.players.count_documents(query)
    
    return {"players": players, "total": total}

@api_router.post("/admin/gift")
async def admin_gift(req: AdminGiftRequest, user: User = Depends(get_admin_user)):
    player = await db.players.find_one({"player_id": req.player_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    update_data = {}
    
    if req.gold > 0:
        update_data["gold"] = player["gold"] + req.gold
    if req.diamonds > 0:
        update_data["diamonds"] = player["diamonds"] + req.diamonds
    if req.ship_type and req.ship_type in SHIP_TYPES:
        owned_ships = player.get("owned_ships", [])
        if req.ship_type not in owned_ships:
            owned_ships.append(req.ship_type)
            update_data["owned_ships"] = owned_ships
    
    if update_data:
        await db.players.update_one({"player_id": req.player_id}, {"$set": update_data})
    
    updated_player = await db.players.find_one({"player_id": req.player_id}, {"_id": 0})
    return {"message": "Gift sent", "player": updated_player}

@api_router.post("/admin/ban")
async def admin_ban(req: AdminBanRequest, user: User = Depends(get_admin_user)):
    player = await db.players.find_one({"player_id": req.player_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    await db.user_sessions.delete_many({"user_id": player["user_id"]})
    await db.users.update_one(
        {"user_id": player["user_id"]},
        {"$set": {"is_banned": True, "ban_reason": req.reason}}
    )
    
    return {"message": f"Player {player['name']} has been banned"}

@api_router.post("/admin/create-bots")
async def admin_create_bots(count: int = 5, difficulty: str = "normal", user: User = Depends(get_admin_user)):
    created = []
    for _ in range(min(count, 20)):
        bot = await create_bot_player(difficulty)
        created.append(bot["name"])
    
    return {"message": f"Created {len(created)} bots", "names": created}

@api_router.post("/admin/simulate-bots")
async def admin_simulate_bots(user: User = Depends(get_admin_user)):
    await simulate_bot_activity()
    return {"message": "Bot activity simulated"}

# ==================== SOUND EFFECTS ====================

@api_router.get("/sounds/list")
async def get_sound_list():
    """Get list of available sound effects"""
    return {
        "battle": [
            {"id": "cannon_fire", "name": "Cannon Fire", "url": "/sounds/cannon_fire.mp3"},
            {"id": "cannon_hit", "name": "Cannon Hit", "url": "/sounds/cannon_hit.mp3"},
            {"id": "explosion", "name": "Explosion", "url": "/sounds/explosion.mp3"},
            {"id": "victory", "name": "Victory", "url": "/sounds/victory.mp3"},
            {"id": "defeat", "name": "Defeat", "url": "/sounds/defeat.mp3"}
        ],
        "ambient": [
            {"id": "sea_waves", "name": "Sea Waves", "url": "/sounds/sea_waves.mp3"},
            {"id": "seagulls", "name": "Seagulls", "url": "/sounds/seagulls.mp3"},
            {"id": "wind", "name": "Wind", "url": "/sounds/wind.mp3"}
        ],
        "ui": [
            {"id": "coin", "name": "Coin", "url": "/sounds/coin.mp3"},
            {"id": "upgrade", "name": "Upgrade", "url": "/sounds/upgrade.mp3"},
            {"id": "click", "name": "Click", "url": "/sounds/click.mp3"}
        ]
    }

# ==================== INCLUDE ROUTER ====================

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    """Initialize bots on startup"""
    await ensure_bots_exist()

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
