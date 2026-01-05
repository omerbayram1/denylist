from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
import random
import math
from datetime import datetime, timezone, timedelta
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    language: str = "tr"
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
    name: str = "Kalyoncu"
    hull: int = 100  # Gövde dayanıklılığı
    max_hull: int = 100
    sails: int = 50  # Yelken hızı
    cannons: int = 10  # Top sayısı
    cannon_damage: int = 15
    crew_capacity: int = 50
    cargo_capacity: int = 100
    speed: int = 10

class CrewMember(BaseModel):
    model_config = ConfigDict(extra="ignore")
    crew_id: str = Field(default_factory=lambda: f"crew_{uuid.uuid4().hex[:8]}")
    name: str
    role: str  # topcu, dumenci, tamirci, savasci
    skill: int = 1  # 1-10
    salary: int = 10
    morale: int = 100

class Player(BaseModel):
    model_config = ConfigDict(extra="ignore")
    player_id: str
    user_id: str
    name: str
    gold: int = 1000
    reputation: int = 0
    level: int = 1
    experience: int = 0
    alliance: Optional[str] = None  # ottoman, spanish, venetian, independent
    ship: Ship = Field(default_factory=Ship)
    crew: List[CrewMember] = Field(default_factory=list)
    inventory: Dict[str, int] = Field(default_factory=lambda: {"food": 50, "wood": 20, "iron": 10, "silk": 0, "spice": 0, "gems": 0})
    position: Dict[str, float] = Field(default_factory=lambda: {"x": 500, "y": 400})
    battles_won: int = 0
    battles_lost: int = 0
    total_loot: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BattleResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    battle_id: str = Field(default_factory=lambda: f"battle_{uuid.uuid4().hex[:12]}")
    attacker_id: str
    defender_id: str
    winner_id: str
    attacker_damage: int
    defender_damage: int
    loot: Dict[str, int]
    experience_gained: int
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MapLocation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    location_id: str
    name: str
    name_en: str
    type: str  # port, island, open_sea, danger_zone
    x: float
    y: float
    alliance: Optional[str] = None
    market_prices: Dict[str, int] = Field(default_factory=dict)

class LeaderboardEntry(BaseModel):
    model_config = ConfigDict(extra="ignore")
    player_id: str
    name: str
    reputation: int
    level: int
    battles_won: int
    total_loot: int

# ==================== REQUEST/RESPONSE MODELS ====================

class SessionRequest(BaseModel):
    session_id: str

class UpgradeShipRequest(BaseModel):
    upgrade_type: str  # hull, sails, cannons

class HireCrewRequest(BaseModel):
    role: str
    name: str

class TradeRequest(BaseModel):
    item: str
    quantity: int
    action: str  # buy or sell

class AttackRequest(BaseModel):
    target_id: str

class MoveRequest(BaseModel):
    x: float
    y: float

class LanguageRequest(BaseModel):
    language: str

# ==================== AUTH HELPER ====================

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

# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/session")
async def create_session(request: SessionRequest, response: Response):
    """Exchange session_id from Emergent Auth for session token"""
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
    
    if existing_user:
        user_id = existing_user["user_id"]
        # Update user info
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": name, "picture": picture}}
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        user = User(
            user_id=user_id,
            email=email,
            name=name,
            picture=picture
        )
        user_dict = user.model_dump()
        user_dict["created_at"] = user_dict["created_at"].isoformat()
        await db.users.insert_one(user_dict)
        
        # Create initial player profile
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
    
    # Remove old sessions for this user
    await db.user_sessions.delete_many({"user_id": user_id})
    await db.user_sessions.insert_one(session_dict)
    
    # Set cookie
    # REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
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
    return user.model_dump()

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
    # Return limited info for other players
    return {
        "player_id": player["player_id"],
        "name": player["name"],
        "level": player["level"],
        "reputation": player["reputation"],
        "alliance": player.get("alliance"),
        "ship": {"name": player["ship"]["name"], "hull": player["ship"]["hull"]}
    }

# ==================== SHIP ENDPOINTS ====================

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
    
    # Check resources
    if player["gold"] < cost.get("gold", 0):
        raise HTTPException(status_code=400, detail="Not enough gold")
    for resource, amount in cost.items():
        if resource != "gold" and player["inventory"].get(resource, 0) < amount:
            raise HTTPException(status_code=400, detail=f"Not enough {resource}")
    
    # Apply upgrade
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
    
    # Deduct resources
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
        return {"message": "Ship is already at full health", "ship": ship}
    
    repair_cost = damage * 5  # 5 gold per HP
    wood_cost = damage // 5
    
    if player["gold"] < repair_cost:
        raise HTTPException(status_code=400, detail="Not enough gold")
    if player["inventory"].get("wood", 0) < wood_cost:
        raise HTTPException(status_code=400, detail="Not enough wood")
    
    ship["hull"] = ship["max_hull"]
    new_gold = player["gold"] - repair_cost
    new_inventory = player["inventory"].copy()
    new_inventory["wood"] = new_inventory.get("wood", 0) - wood_cost
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"ship": ship, "gold": new_gold, "inventory": new_inventory}}
    )
    
    return {"message": "Ship repaired", "ship": ship, "gold": new_gold}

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

# ==================== BATTLE ENDPOINTS ====================

@api_router.post("/battle/npc")
async def battle_npc(user: User = Depends(get_current_user)):
    """Battle an NPC ship"""
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    if player["ship"]["hull"] <= 0:
        raise HTTPException(status_code=400, detail="Ship is destroyed, repair first")
    
    # Generate NPC based on player level
    npc_level = max(1, player["level"] + random.randint(-1, 1))
    npc_hull = 50 + (npc_level * 20)
    npc_damage = 10 + (npc_level * 5)
    
    # Calculate battle
    player_total_damage = player["ship"]["cannon_damage"] * player["ship"]["cannons"]
    crew_bonus = sum(c["skill"] for c in player["crew"] if c["role"] == "topcu") * 5
    player_total_damage += crew_bonus
    
    # Simulate battle rounds
    player_hull = player["ship"]["hull"]
    rounds = 0
    
    while player_hull > 0 and npc_hull > 0 and rounds < 10:
        # Player attacks
        npc_hull -= player_total_damage + random.randint(-20, 20)
        # NPC attacks
        player_hull -= npc_damage + random.randint(-10, 10)
        rounds += 1
    
    player_hull = max(0, player_hull)
    npc_hull = max(0, npc_hull)
    
    won = npc_hull <= 0 and player_hull > 0
    
    # Calculate rewards/losses
    experience = 50 * npc_level if won else 10
    loot = {}
    
    if won:
        loot = {
            "gold": random.randint(100, 300) * npc_level,
            "wood": random.randint(5, 15),
            "iron": random.randint(3, 10),
            "food": random.randint(10, 30)
        }
        # Rare loot chance
        if random.random() < 0.2:
            loot["silk"] = random.randint(1, 5)
        if random.random() < 0.1:
            loot["spice"] = random.randint(1, 3)
        if random.random() < 0.05:
            loot["gems"] = random.randint(1, 2)
    
    # Update player
    new_experience = player["experience"] + experience
    new_level = player["level"]
    if new_experience >= new_level * 100:
        new_level += 1
        new_experience = 0
    
    new_inventory = player["inventory"].copy()
    new_gold = player["gold"]
    for item, amount in loot.items():
        if item == "gold":
            new_gold += amount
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
            "inventory": new_inventory,
            "experience": new_experience,
            "level": new_level,
            "reputation": new_reputation,
            "battles_won": new_battles_won,
            "battles_lost": new_battles_lost,
            "total_loot": new_total_loot
        }}
    )
    
    return {
        "victory": won,
        "rounds": rounds,
        "player_damage_taken": player["ship"]["hull"] - player_hull,
        "npc_defeated": npc_hull <= 0,
        "loot": loot,
        "experience": experience,
        "level_up": new_level > player["level"],
        "new_level": new_level,
        "ship_hull": player_hull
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
    
    # Calculate battle
    player_power = player["ship"]["cannon_damage"] * player["ship"]["cannons"]
    player_power += sum(c["skill"] for c in player["crew"] if c["role"] == "topcu") * 5
    
    target_power = target["ship"]["cannon_damage"] * target["ship"]["cannons"]
    target_power += sum(c["skill"] for c in target["crew"] if c["role"] == "topcu") * 5
    
    # Simulate
    player_hull = player["ship"]["hull"]
    target_hull = target["ship"]["hull"]
    rounds = 0
    
    while player_hull > 0 and target_hull > 0 and rounds < 10:
        target_hull -= player_power + random.randint(-30, 30)
        player_hull -= target_power + random.randint(-30, 30)
        rounds += 1
    
    player_hull = max(0, player_hull)
    target_hull = max(0, target_hull)
    
    won = target_hull <= 0 or (player_hull > 0 and player_hull > target_hull)
    
    # Calculate loot (steal from loser)
    loot = {}
    if won:
        stolen_gold = min(target["gold"] // 4, 500)
        loot["gold"] = stolen_gold
        
        # Update target (loser)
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
        # Attacker loses
        await db.players.update_one(
            {"player_id": req.target_id},
            {"$set": {
                "ship.hull": target_hull,
                "reputation": target["reputation"] + 10,
                "battles_won": target["battles_won"] + 1
            }}
        )
    
    # Update attacker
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
    
    # Record battle
    battle = BattleResult(
        attacker_id=player["player_id"],
        defender_id=req.target_id,
        winner_id=player["player_id"] if won else req.target_id,
        attacker_damage=player["ship"]["hull"] - player_hull,
        defender_damage=target["ship"]["hull"] - target_hull,
        loot=loot,
        experience_gained=50 if won else 20
    )
    battle_dict = battle.model_dump()
    battle_dict["created_at"] = battle_dict["created_at"].isoformat()
    await db.battles.insert_one(battle_dict)
    
    return {
        "victory": won,
        "rounds": rounds,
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
    # Add dynamic market prices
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

@api_router.post("/player/move")
async def move_player(req: MoveRequest, user: User = Depends(get_current_user)):
    """Move player on map"""
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    # Calculate distance and time
    current_x = player["position"]["x"]
    current_y = player["position"]["y"]
    distance = math.sqrt((req.x - current_x) ** 2 + (req.y - current_y) ** 2)
    
    # Food consumption based on distance
    food_cost = int(distance / 50) + 1
    if player["inventory"].get("food", 0) < food_cost:
        raise HTTPException(status_code=400, detail="Not enough food for journey")
    
    new_inventory = player["inventory"].copy()
    new_inventory["food"] = new_inventory.get("food", 0) - food_cost
    
    await db.players.update_one(
        {"user_id": user.user_id},
        {"$set": {"position": {"x": req.x, "y": req.y}, "inventory": new_inventory}}
    )
    
    # Check for events at new location
    event = None
    for loc in LOCATIONS:
        if abs(loc["x"] - req.x) < 30 and abs(loc["y"] - req.y) < 30:
            event = {"type": "arrived", "location": loc}
            break
    
    # Random encounter chance
    if event is None and random.random() < 0.15:
        event = {"type": "encounter", "message": "Enemy ship spotted!"}
    
    return {
        "position": {"x": req.x, "y": req.y},
        "food_consumed": food_cost,
        "event": event
    }

# ==================== MARKET ENDPOINTS ====================

@api_router.post("/market/trade")
async def trade(req: TradeRequest, user: User = Depends(get_current_user)):
    """Buy or sell items at market"""
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    # Base prices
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
        
        # Check cargo capacity
        current_cargo = sum(new_inventory.values())
        if current_cargo + req.quantity > player["ship"]["cargo_capacity"]:
            raise HTTPException(status_code=400, detail="Not enough cargo space")
        
        new_gold -= total_cost
        new_inventory[req.item] = new_inventory.get(req.item, 0) + req.quantity
        
    elif req.action == "sell":
        if new_inventory.get(req.item, 0) < req.quantity:
            raise HTTPException(status_code=400, detail="Not enough items to sell")
        
        # Sell at 70% of base price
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

# ==================== LEADERBOARD ENDPOINTS ====================

@api_router.get("/leaderboard")
async def get_leaderboard(sort_by: str = "reputation", limit: int = 20):
    """Get leaderboard"""
    valid_sorts = ["reputation", "level", "battles_won", "total_loot"]
    if sort_by not in valid_sorts:
        sort_by = "reputation"
    
    players = await db.players.find(
        {},
        {"_id": 0, "player_id": 1, "name": 1, "reputation": 1, "level": 1, "battles_won": 1, "total_loot": 1, "alliance": 1}
    ).sort(sort_by, -1).limit(limit).to_list(limit)
    
    return players

@api_router.get("/leaderboard/pvp-targets")
async def get_pvp_targets(user: User = Depends(get_current_user)):
    """Get list of players that can be attacked"""
    player = await db.players.find_one({"user_id": user.user_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    
    # Get players within level range
    min_level = max(1, player["level"] - 2)
    max_level = player["level"] + 2
    
    targets = await db.players.find(
        {
            "user_id": {"$ne": user.user_id},
            "level": {"$gte": min_level, "$lte": max_level},
            "ship.hull": {"$gt": 0}
        },
        {"_id": 0, "player_id": 1, "name": 1, "level": 1, "reputation": 1, "alliance": 1}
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

# ==================== INCLUDE ROUTER ====================

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
