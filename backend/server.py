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
import httpx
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
        "price_gold": 0,
        "price_diamond": 0,
        "is_starter": True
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
        "price_gold": 5000,
        "price_diamond": 50,
        "is_starter": False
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
        "price_gold": 10000,
        "price_diamond": 100,
        "is_starter": False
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
        "price_gold": 0,
        "price_diamond": 200,
        "is_starter": False,
        "is_premium": True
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
        "price_gold": 0,
        "price_diamond": 500,
        "is_starter": False,
        "is_premium": True,
        "is_legendary": True
    }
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
    verification_token: Optional[str] = None
    auth_type: str = "email"  # email or google
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    session_token: str
    expires_at: datetime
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
    skin: str = "default"

class CrewMember(BaseModel):
    model_config = ConfigDict(extra="ignore")
    crew_id: str = Field(default_factory=lambda: f"crew_{uuid.uuid4().hex[:8]}")
    name: str
    role: str
    skill: int = 1
    salary: int = 10
    morale: int = 100

class Player(BaseModel):
    model_config = ConfigDict(extra="ignore")
    player_id: str
    user_id: str
    name: str
    gold: int = 1000
    diamonds: int = 10  # Premium currency
    reputation: int = 0
    level: int = 1
    experience: int = 0
    alliance: Optional[str] = None
    ship: Ship = Field(default_factory=Ship)
    owned_ships: List[str] = Field(default_factory=lambda: ["kadirga"])
    crew: List[CrewMember] = Field(default_factory=list)
    inventory: Dict[str, int] = Field(default_factory=lambda: {"food": 50, "wood": 20, "iron": 10, "silk": 0, "spice": 0, "gems": 0})
    position: Dict[str, float] = Field(default_factory=lambda: {"x": 500, "y": 400})
    rotation: float = 0
    battles_won: int = 0
    battles_lost: int = 0
    total_loot: int = 0
    is_sailing: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Enemy(BaseModel):
    model_config = ConfigDict(extra="ignore")
    enemy_id: str = Field(default_factory=lambda: f"enemy_{uuid.uuid4().hex[:12]}")
    name: str
    ship_type: str
    hull: int
    max_hull: int
    cannons: int
    cannon_damage: int
    speed: int
    position: Dict[str, float]
    rotation: float = 0
    level: int = 1
    loot_multiplier: float = 1.0
    alliance: Optional[str] = None
    is_boss: bool = False

class BattleResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    battle_id: str = Field(default_factory=lambda: f"battle_{uuid.uuid4().hex[:12]}")
    attacker_id: str
    defender_id: str
    defender_type: str = "npc"  # npc or player
    winner_id: str
    attacker_damage: int
    defender_damage: int
    loot: Dict[str, int]
    experience_gained: int
    battle_log: List[Dict] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MapLocation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    location_id: str
    name: str
    name_en: str
    type: str
    x: float
    y: float
    alliance: Optional[str] = None
    market_prices: Dict[str, int] = Field(default_factory=dict)

# ==================== REQUEST/RESPONSE MODELS ====================

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    name: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class SessionRequest(BaseModel):
    session_id: str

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
    target_type: str = "npc"  # npc or player

class MoveRequest(BaseModel):
    x: float
    y: float
    rotation: Optional[float] = None

class LanguageRequest(BaseModel):
    language: str

class BuyShipRequest(BaseModel):
    ship_type: str
    currency: str = "gold"  # gold or diamond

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

class SpeedUpRequest(BaseModel):
    action: str  # repair, upgrade
    target: Optional[str] = None

# ==================== AUTH HELPER ====================

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def generate_session_token() -> str:
    return secrets.token_urlsafe(32)

def generate_verification_token() -> str:
    return secrets.token_urlsafe(16)

async def get_current_user(request: Request) -> User:
    """Get current authenticated user from session token"""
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
    """Get current user and verify admin status"""
    user = await get_current_user(request)
    if not user.is_admin and user.email != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/register")
async def register(req: RegisterRequest, response: Response):
    """Register with email and password"""
    # Check if email exists
    existing = await db.users.find_one({"email": req.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    verification_token = generate_verification_token()
    is_admin = req.email == ADMIN_EMAIL
    
    user = User(
        user_id=user_id,
        email=req.email,
        name=req.name,
        password_hash=hash_password(req.password),
        is_admin=is_admin,
        is_verified=True,  # Auto-verify for now
        verification_token=verification_token,
        auth_type="email"
    )
    
    user_dict = user.model_dump()
    user_dict["created_at"] = user_dict["created_at"].isoformat()
    await db.users.insert_one(user_dict)
    
    # Create player profile
    player = Player(
        player_id=f"player_{uuid.uuid4().hex[:12]}",
        user_id=user_id,
        name=req.name
    )
    player_dict = player.model_dump()
    player_dict["created_at"] = player_dict["created_at"].isoformat()
    await db.players.insert_one(player_dict)
    
    # Create session
    session_token = generate_session_token()
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    
    session = UserSession(
        user_id=user_id,
        session_token=session_token,
        expires_at=expires_at
    )
    session_dict = session.model_dump()
    session_dict["expires_at"] = session_dict["expires_at"].isoformat()
    session_dict["created_at"] = session_dict["created_at"].isoformat()
    await db.user_sessions.insert_one(session_dict)
    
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
        "user": {
            "user_id": user_id,
            "email": req.email,
            "name": req.name,
            "is_admin": is_admin
        },
        "message": "Registration successful"
    }

@api_router.post("/auth/login")
async def login(req: LoginRequest, response: Response):
    """Login with email and password"""
    user = await db.users.find_one({"email": req.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not user.get("password_hash"):
        raise HTTPException(status_code=401, detail="Please use Google login for this account")
    
    if not verify_password(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Create session
    session_token = generate_session_token()
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    
    # Remove old sessions
    await db.user_sessions.delete_many({"user_id": user["user_id"]})
    
    session = UserSession(
        user_id=user["user_id"],
        session_token=session_token,
        expires_at=expires_at
    )
    session_dict = session.model_dump()
    session_dict["expires_at"] = session_dict["expires_at"].isoformat()
    session_dict["created_at"] = session_dict["created_at"].isoformat()
    await db.user_sessions.insert_one(session_dict)
    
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
        "user": {
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user["name"],
            "is_admin": user.get("is_admin", False)
        },
        "message": "Login successful"
    }

@api_router.post("/auth/session")
async def create_session(request: SessionRequest, response: Response):
    """Exchange session_id from Emergent Auth for session token (Google OAuth)"""
    try:
        async with httpx.AsyncClient() as client_http:
            auth_response = await client_http.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": request.session_id}
            )
            
            if auth_response.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session_id")
            
            auth_data = auth_response.json()
    except httpx.RequestError as e:
        logger.error(f"Auth request failed: {e}")
        raise HTTPException(status_code=500, detail="Authentication service unavailable")
    
    email = auth_data.get("email")
    name = auth_data.get("name")
    picture = auth_data.get("picture")
    session_token = auth_data.get("session_token")
    
    # Check if user exists
    existing_user = await db.users.find_one({"email": email}, {"_id": 0})
    is_admin = email == ADMIN_EMAIL
    
    if existing_user:
        user_id = existing_user["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": name, "picture": picture, "is_admin": is_admin}}
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        user = User(
            user_id=user_id,
            email=email,
            name=name,
            picture=picture,
            is_admin=is_admin,
            is_verified=True,
            auth_type="google"
        )
        user_dict = user.model_dump()
        user_dict["created_at"] = user_dict["created_at"].isoformat()
        await db.users.insert_one(user_dict)
        
        player = Player(
            player_id=f"player_{uuid.uuid4().hex[:12]}",
            user_id=user_id,
            name=name.split()[0] if name else "Korsan"
        )
        player_dict = player.model_dump()
        player_dict["created_at"] = player_dict["created_at"].isoformat()
        await db.players.insert_one(player_dict)
    
    # Create session
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    session = UserSession(
        user_id=user_id,
        session_token=session_token,
        expires_at=expires_at
    )
    session_dict = session.model_dump()
    session_dict["expires_at"] = session_dict["expires_at"].isoformat()
    session_dict["created_at"] = session_dict["created_at"].isoformat()
    
    await db.user_sessions.delete_many({"user_id": user_id})
    await db.user_sessions.insert_one(session_dict)
    
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7 * 24 * 60 * 60
    )
    
    user_data = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return {"user": user_data, "message": "Login successful"}

@api_router.get("/auth/me")
async def get_me(user: User = Depends(get_current_user)):
    """Get current user info"""
    user_dict = user.model_dump()
    user_dict.pop("password_hash", None)
    user_dict.pop("verification_token", None)
    return user_dict

@api_router.post("/auth/logout")
async def logout(response: Response, user: User = Depends(get_current_user)):
    """Logout and clear session"""
    await db.user_sessions.delete_many({"user_id": user.user_id})
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out successfully"}

@api_router.put("/auth/language")
async def update_language(req: LanguageRequest, user: User = Depends(get_current_user)):
    """Update user language preference"""
    await db.users.update_one(
        {"user_id": user.user_id},
        {"$set": {"language": req.language}}
    )
    return {"message": "Language updated", "language": req.language}

# ==================== PLAYER ENDPOINTS ====================

@api_router.get("/player")
async def get_player(user: User = Depends(get_current_user)):
    """Get player profile"""
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    return player

@api_router.get("/player/{player_id}")
async def get_player_by_id(player_id: str):
    """Get player by ID (for PvP)"""
    player = await db.players.find_one({"player_id": player_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    return {
        "player_id": player["player_id"],
        "name": player["name"],
        "level": player["level"],
        "reputation": player["reputation"],
        "alliance": player.get("alliance"),
        "ship": player["ship"]
    }

@api_router.post("/player/move")
async def move_player(req: MoveRequest, user: User = Depends(get_current_user)):
    """Move player on map"""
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
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": update_data}
    )
    
    # Check for events
    event = None
    for loc in LOCATIONS:
        if abs(loc["x"] - req.x) < 30 and abs(loc["y"] - req.y) < 30:
            event = {"type": "arrived", "location": loc}
            break
    
    # Random encounter
    if event is None and random.random() < 0.2:
        enemy = generate_enemy(player["level"])
        event = {"type": "encounter", "enemy": enemy}
    
    return {
        "position": {"x": req.x, "y": req.y},
        "food_consumed": food_cost,
        "event": event
    }

@api_router.post("/player/stop-sailing")
async def stop_sailing(user: User = Depends(get_current_user)):
    """Stop sailing mode"""
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"is_sailing": False}}
    )
    return {"message": "Stopped sailing"}

# ==================== SHIP ENDPOINTS ====================

@api_router.get("/ships/types")
async def get_ship_types():
    """Get all available ship types"""
    return SHIP_TYPES

@api_router.post("/ship/upgrade")
async def upgrade_ship(req: UpgradeShipRequest, user: User = Depends(get_current_user)):
    """Upgrade ship component"""
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    costs = {
        "hull": {"gold": 500, "wood": 30, "iron": 20},
        "sails": {"gold": 300, "wood": 20},
        "cannons": {"gold": 800, "iron": 40}
    }
    
    if req.upgrade_type not in costs:
        raise HTTPException(status_code=400, detail="Invalid upgrade type")
    
    cost = costs[req.upgrade_type]
    
    if player["gold"] < cost.get("gold", 0):
        raise HTTPException(status_code=400, detail="Not enough gold")
    for resource, amount in cost.items():
        if resource != "gold" and player["inventory"].get(resource, 0) < amount:
            raise HTTPException(status_code=400, detail=f"Not enough {resource}")
    
    ship = player["ship"]
    if req.upgrade_type == "hull":
        ship["max_hull"] += 20
        ship["hull"] = ship["max_hull"]
    elif req.upgrade_type == "sails":
        ship["sails"] += 10
        ship["speed"] += 2
    elif req.upgrade_type == "cannons":
        ship["cannons"] += 2
        ship["cannon_damage"] += 5
    
    new_gold = player["gold"] - cost.get("gold", 0)
    new_inventory = player["inventory"].copy()
    for resource, amount in cost.items():
        if resource != "gold":
            new_inventory[resource] = new_inventory.get(resource, 0) - amount
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"ship": ship, "gold": new_gold, "inventory": new_inventory}}
    )
    
    return {"message": "Ship upgraded", "ship": ship, "gold": new_gold, "inventory": new_inventory}

@api_router.post("/ship/repair")
async def repair_ship(user: User = Depends(get_current_user)):
    """Repair ship hull"""
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    ship = player["ship"]
    damage = ship["max_hull"] - ship["hull"]
    
    if damage == 0:
        return {"message": "Ship is already at full health", "ship": ship, "gold": player["gold"]}
    
    repair_cost = max(10, damage * 2)  # Minimum 10 gold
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

@api_router.post("/ship/buy")
async def buy_ship(req: BuyShipRequest, user: User = Depends(get_current_user)):
    """Buy a new ship"""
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
    """Select a ship to use"""
    if req.ship_type not in SHIP_TYPES:
        raise HTTPException(status_code=400, detail="Invalid ship type")
    
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    if req.ship_type not in player.get("owned_ships", []):
        raise HTTPException(status_code=400, detail="You don't own this ship")
    
    ship_info = SHIP_TYPES[req.ship_type]
    new_ship = Ship(
        ship_type=req.ship_type,
        name=ship_info["name_tr"],
        hull=ship_info["hull"],
        max_hull=ship_info["max_hull"],
        sails=ship_info["sails"],
        cannons=ship_info["cannons"],
        cannon_damage=ship_info["cannon_damage"],
        crew_capacity=ship_info["crew_capacity"],
        cargo_capacity=ship_info["cargo_capacity"],
        speed=ship_info["speed"]
    )
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"ship": new_ship.model_dump()}}
    )
    
    return {"message": "Ship selected", "ship": new_ship.model_dump()}

@api_router.post("/ship/speed-repair")
async def speed_repair(user: User = Depends(get_current_user)):
    """Instantly repair ship using diamonds"""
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

# ==================== CREW ENDPOINTS ====================

@api_router.post("/crew/hire")
async def hire_crew(req: HireCrewRequest, user: User = Depends(get_current_user)):
    """Hire a new crew member"""
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    if len(player["crew"]) >= player["ship"]["crew_capacity"]:
        raise HTTPException(status_code=400, detail="Crew is full")
    
    hire_costs = {"topcu": 200, "dumenci": 150, "tamirci": 180, "savasci": 250}
    cost = hire_costs.get(req.role, 150)
    
    if player["gold"] < cost:
        raise HTTPException(status_code=400, detail="Not enough gold")
    
    crew_member = CrewMember(
        name=req.name,
        role=req.role,
        skill=random.randint(1, 5)
    )
    
    new_crew = player["crew"] + [crew_member.model_dump()]
    new_gold = player["gold"] - cost
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"crew": new_crew, "gold": new_gold}}
    )
    
    return {"message": "Crew hired", "crew_member": crew_member.model_dump(), "gold": new_gold}

@api_router.delete("/crew/{crew_id}")
async def fire_crew(crew_id: str, user: User = Depends(get_current_user)):
    """Fire a crew member"""
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    new_crew = [c for c in player["crew"] if c["crew_id"] != crew_id]
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"crew": new_crew}}
    )
    
    return {"message": "Crew member dismissed", "crew": new_crew}

# ==================== ENEMY GENERATION ====================

def generate_enemy(player_level: int, is_boss: bool = False) -> Dict:
    """Generate a random enemy based on player level"""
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
        "speed": 8 + enemy_level,
        "level": enemy_level,
        "loot_multiplier": enemy_info["loot_mod"],
        "is_boss": is_boss,
        "position": {
            "x": random.randint(100, 700),
            "y": random.randint(100, 400)
        }
    }

# ==================== BATTLE ENDPOINTS ====================

@api_router.get("/battle/enemies")
async def get_nearby_enemies(user: User = Depends(get_current_user)):
    """Get enemies near player position"""
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    # Generate 3-5 enemies
    num_enemies = random.randint(3, 5)
    enemies = [generate_enemy(player["level"]) for _ in range(num_enemies)]
    
    # 10% chance for a boss
    if random.random() < 0.1:
        enemies.append(generate_enemy(player["level"], is_boss=True))
    
    return enemies

@api_router.post("/battle/npc")
async def battle_npc(user: User = Depends(get_current_user)):
    """Battle an NPC ship"""
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    if player["ship"]["hull"] <= 0:
        raise HTTPException(status_code=400, detail="Ship is destroyed, repair first")
    
    # Generate enemy
    enemy = generate_enemy(player["level"])
    
    # Battle simulation with detailed log
    battle_log = []
    player_hull = player["ship"]["hull"]
    enemy_hull = enemy["hull"]
    
    player_damage = player["ship"]["cannon_damage"] * player["ship"]["cannons"]
    crew_bonus = sum(c["skill"] for c in player["crew"] if c["role"] == "topcu") * 5
    player_damage += crew_bonus
    
    enemy_damage = enemy["cannon_damage"] * enemy["cannons"]
    
    round_num = 0
    while player_hull > 0 and enemy_hull > 0 and round_num < 10:
        round_num += 1
        
        # Player attacks
        player_hit = player_damage + random.randint(-20, 20)
        enemy_hull -= player_hit
        battle_log.append({
            "round": round_num,
            "attacker": "player",
            "damage": player_hit,
            "target_hull": max(0, enemy_hull)
        })
        
        if enemy_hull <= 0:
            break
        
        # Enemy attacks
        enemy_hit = enemy_damage + random.randint(-10, 10)
        player_hull -= enemy_hit
        battle_log.append({
            "round": round_num,
            "attacker": "enemy",
            "damage": enemy_hit,
            "target_hull": max(0, player_hull)
        })
    
    player_hull = max(0, player_hull)
    enemy_hull = max(0, enemy_hull)
    
    won = enemy_hull <= 0 and player_hull > 0
    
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
        # Diamond drop chance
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
    
    new_reputation = player["reputation"] + (10 if won else -5)
    new_battles_won = player["battles_won"] + (1 if won else 0)
    new_battles_lost = player["battles_lost"] + (0 if won else 1)
    new_total_loot = player["total_loot"] + loot.get("gold", 0)
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {
            "ship": ship,
            "gold": new_gold,
            "diamonds": new_diamonds,
            "inventory": new_inventory,
            "experience": new_experience,
            "level": new_level,
            "reputation": new_reputation,
            "battles_won": new_battles_won,
            "battles_lost": new_battles_lost,
            "total_loot": new_total_loot
        }}
    )
    
    # Record battle
    battle = BattleResult(
        attacker_id=player["player_id"],
        defender_id=enemy["enemy_id"],
        defender_type="npc",
        winner_id=player["player_id"] if won else enemy["enemy_id"],
        attacker_damage=player["ship"]["hull"] - player_hull,
        defender_damage=enemy["max_hull"] - enemy_hull,
        loot=loot,
        experience_gained=experience,
        battle_log=battle_log
    )
    battle_dict = battle.model_dump()
    battle_dict["created_at"] = battle_dict["created_at"].isoformat()
    await db.battles.insert_one(battle_dict)
    
    return {
        "victory": won,
        "enemy": enemy,
        "rounds": round_num,
        "battle_log": battle_log,
        "player_damage_taken": player["ship"]["hull"] - player_hull,
        "enemy_damage_taken": enemy["max_hull"] - enemy_hull,
        "loot": loot,
        "experience": experience,
        "level_up": level_up,
        "new_level": new_level,
        "ship_hull": player_hull,
        "diamonds_earned": loot.get("diamonds", 0)
    }

@api_router.post("/battle/pvp")
async def battle_pvp(req: AttackRequest, user: User = Depends(get_current_user)):
    """Battle another player"""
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
    
    # Battle calculation
    battle_log = []
    player_hull = player["ship"]["hull"]
    target_hull = target["ship"]["hull"]
    
    player_power = player["ship"]["cannon_damage"] * player["ship"]["cannons"]
    player_power += sum(c["skill"] for c in player["crew"] if c["role"] == "topcu") * 5
    
    target_power = target["ship"]["cannon_damage"] * target["ship"]["cannons"]
    target_power += sum(c["skill"] for c in target["crew"] if c["role"] == "topcu") * 5
    
    round_num = 0
    while player_hull > 0 and target_hull > 0 and round_num < 10:
        round_num += 1
        
        player_hit = player_power + random.randint(-30, 30)
        target_hull -= player_hit
        battle_log.append({"round": round_num, "attacker": "player", "damage": player_hit})
        
        if target_hull <= 0:
            break
            
        target_hit = target_power + random.randint(-30, 30)
        player_hull -= target_hit
        battle_log.append({"round": round_num, "attacker": "target", "damage": target_hit})
    
    player_hull = max(0, player_hull)
    target_hull = max(0, target_hull)
    
    won = target_hull <= 0 or (player_hull > 0 and player_hull > target_hull)
    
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
    
    new_gold = player["gold"] + loot.get("gold", 0)
    new_reputation = player["reputation"] + (20 if won else -10)
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {
            "ship": ship,
            "gold": new_gold,
            "reputation": new_reputation,
            "battles_won": player["battles_won"] + (1 if won else 0),
            "battles_lost": player["battles_lost"] + (0 if won else 1),
            "total_loot": player["total_loot"] + loot.get("gold", 0)
        }}
    )
    
    return {
        "victory": won,
        "rounds": round_num,
        "battle_log": battle_log,
        "your_damage": player["ship"]["hull"] - player_hull,
        "enemy_damage": target["ship"]["hull"] - target_hull,
        "loot": loot,
        "your_hull": player_hull,
        "enemy_name": target["name"]
    }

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
    """Get all map locations"""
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
    """Buy or sell items at market"""
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    base_prices = {
        "food": 10, "wood": 20, "iron": 35,
        "silk": 75, "spice": 120, "gems": 300
    }
    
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
    else:
        raise HTTPException(status_code=400, detail="Invalid action")
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"gold": new_gold, "inventory": new_inventory}}
    )
    
    return {"gold": new_gold, "inventory": new_inventory}

# ==================== DIAMOND SHOP ====================

@api_router.get("/shop/diamonds")
async def get_diamond_shop():
    """Get diamond shop items"""
    return {
        "ships": [
            {"type": k, **v} for k, v in SHIP_TYPES.items() 
            if v.get("is_premium") or v["price_diamond"] > 0
        ],
        "boosters": [
            {"id": "speed_repair", "name_tr": "Anında Tamir", "name_en": "Instant Repair", "cost": 5},
            {"id": "double_loot", "name_tr": "2x Ganimet (1 saat)", "name_en": "2x Loot (1 hour)", "cost": 10},
            {"id": "exp_boost", "name_tr": "2x XP (1 saat)", "name_en": "2x XP (1 hour)", "cost": 10},
        ],
        "resources": [
            {"id": "gold_pack_small", "name_tr": "1000 Altın", "name_en": "1000 Gold", "amount": 1000, "cost": 10},
            {"id": "gold_pack_medium", "name_tr": "5000 Altın", "name_en": "5000 Gold", "amount": 5000, "cost": 40},
            {"id": "gold_pack_large", "name_tr": "15000 Altın", "name_en": "15000 Gold", "amount": 15000, "cost": 100},
        ]
    }

@api_router.post("/shop/buy-gold")
async def buy_gold_with_diamonds(amount: int, user: User = Depends(get_current_user)):
    """Buy gold with diamonds"""
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    # 1 diamond = 100 gold
    gold_per_diamond = 100
    diamonds_needed = max(1, amount // gold_per_diamond)
    gold_to_add = diamonds_needed * gold_per_diamond
    
    if player["diamonds"] < diamonds_needed:
        raise HTTPException(status_code=400, detail="Not enough diamonds")
    
    new_diamonds = player["diamonds"] - diamonds_needed
    new_gold = player["gold"] + gold_to_add
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"diamonds": new_diamonds, "gold": new_gold}}
    )
    
    return {"diamonds": new_diamonds, "gold": new_gold, "gold_added": gold_to_add}

# ==================== LEADERBOARD ENDPOINTS ====================

@api_router.get("/leaderboard")
async def get_leaderboard(sort_by: str = "reputation", limit: int = 20):
    """Get leaderboard"""
    valid_sorts = ["reputation", "level", "battles_won", "total_loot", "diamonds"]
    if sort_by not in valid_sorts:
        sort_by = "reputation"
    
    players = await db.players.find(
        {},
        {"_id": 0, "player_id": 1, "name": 1, "reputation": 1, "level": 1, "battles_won": 1, "total_loot": 1, "alliance": 1, "diamonds": 1}
    ).sort(sort_by, -1).limit(limit).to_list(limit)
    
    return players

@api_router.get("/leaderboard/pvp-targets")
async def get_pvp_targets(user: User = Depends(get_current_user)):
    """Get list of players that can be attacked"""
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    min_level = max(1, player["level"] - 2)
    max_level = player["level"] + 2
    
    targets = await db.players.find(
        {
            "user_id": {"$ne": user.user_id},
            "level": {"$gte": min_level, "$lte": max_level},
            "ship.hull": {"$gt": 0}
        },
        {"_id": 0, "player_id": 1, "name": 1, "level": 1, "reputation": 1, "alliance": 1, "ship": 1}
    ).limit(10).to_list(10)
    
    return targets

# ==================== ALLIANCE ENDPOINTS ====================

@api_router.post("/alliance/join/{alliance}")
async def join_alliance(alliance: str, user: User = Depends(get_current_user)):
    """Join an alliance"""
    valid_alliances = ["ottoman", "spanish", "venetian", "independent"]
    if alliance not in valid_alliances:
        raise HTTPException(status_code=400, detail="Invalid alliance")
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"alliance": alliance}}
    )
    
    return {"message": f"Joined {alliance} alliance", "alliance": alliance}

# ==================== ADMIN ENDPOINTS ====================

@api_router.get("/admin/stats")
async def get_admin_stats(user: User = Depends(get_admin_user)):
    """Get game statistics (admin only)"""
    total_users = await db.users.count_documents({})
    total_players = await db.players.count_documents({})
    total_battles = await db.battles.count_documents({})
    
    # Top players
    top_players = await db.players.find(
        {},
        {"_id": 0, "player_id": 1, "name": 1, "level": 1, "gold": 1, "diamonds": 1, "reputation": 1}
    ).sort("reputation", -1).limit(10).to_list(10)
    
    # Recent registrations
    recent_users = await db.users.find(
        {},
        {"_id": 0, "user_id": 1, "email": 1, "name": 1, "created_at": 1}
    ).sort("created_at", -1).limit(10).to_list(10)
    
    return {
        "total_users": total_users,
        "total_players": total_players,
        "total_battles": total_battles,
        "top_players": top_players,
        "recent_users": recent_users
    }

@api_router.get("/admin/players")
async def get_all_players(user: User = Depends(get_admin_user), skip: int = 0, limit: int = 50):
    """Get all players (admin only)"""
    players = await db.players.find(
        {},
        {"_id": 0}
    ).skip(skip).limit(limit).to_list(limit)
    
    total = await db.players.count_documents({})
    
    return {"players": players, "total": total}

@api_router.post("/admin/gift")
async def admin_gift(req: AdminGiftRequest, user: User = Depends(get_admin_user)):
    """Give gifts to a player (admin only)"""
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
        await db.players.update_one(
            {"player_id": req.player_id},
            {"$set": update_data}
        )
    
    updated_player = await db.players.find_one({"player_id": req.player_id}, {"_id": 0})
    
    return {"message": "Gift sent", "player": updated_player}

@api_router.post("/admin/ban")
async def admin_ban(req: AdminBanRequest, user: User = Depends(get_admin_user)):
    """Ban a player (admin only)"""
    player = await db.players.find_one({"player_id": req.player_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    # Delete user sessions
    await db.user_sessions.delete_many({"user_id": player["user_id"]})
    
    # Mark user as banned
    await db.users.update_one(
        {"user_id": player["user_id"]},
        {"$set": {"is_banned": True, "ban_reason": req.reason}}
    )
    
    return {"message": f"Player {player['name']} has been banned"}

@api_router.post("/admin/unban/{player_id}")
async def admin_unban(player_id: str, user: User = Depends(get_admin_user)):
    """Unban a player (admin only)"""
    player = await db.players.find_one({"player_id": player_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    await db.users.update_one(
        {"user_id": player["user_id"]},
        {"$unset": {"is_banned": "", "ban_reason": ""}}
    )
    
    return {"message": f"Player {player['name']} has been unbanned"}

@api_router.post("/admin/set-level")
async def admin_set_level(player_id: str, level: int, user: User = Depends(get_admin_user)):
    """Set player level (admin only)"""
    await db.players.update_one(
        {"player_id": player_id},
        {"$set": {"level": level, "experience": 0}}
    )
    return {"message": f"Level set to {level}"}

# ==================== INCLUDE ROUTER ====================

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
