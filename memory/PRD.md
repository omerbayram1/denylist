# Akdeniz Korsanları - PRD (Product Requirements Document)

## Original Problem Statement
16. yüzyıl Akdeniz'inde geçen tarihi bir korsan simülasyonu tarayıcı tabanlı oyun. Oyuncu küçük bir tekneyle başlayarak Osmanlı, İspanyol, Venedik ve diğer devletlerin gemilerine saldıran bir korsan kaptanı.

## User Personas
1. **Casual Gamer**: Hızlı oturumlarla eğlenmek isteyen oyuncu
2. **Strategy Enthusiast**: Derin mekanikler ve uzun vadeli ilerleme arayan oyuncu  
3. **History Buff**: Tarihi doğruluk ve Akdeniz tarihi ile ilgilenen oyuncu
4. **Competitive Player**: PvP ve sıralama tabloları ile rekabet etmek isteyen oyuncu

## Core Requirements (Static)
- Tarayıcı tabanlı HTML5 oyun
- Responsive tasarım (mobil uyumlu)
- Düşük sistem gereksinimleri
- Türkçe ve İngilizce dil desteği
- Kullanıcı kayıt ve giriş sistemi

## What's Been Implemented ✅

### Phase 1 - MVP (Completed: January 2025)

#### Backend (FastAPI + MongoDB)
- [x] Emergent Google OAuth Authentication
- [x] User & Player models with full CRUD
- [x] Ship management system (upgrade hull, sails, cannons, repair)
- [x] Crew management (hire, fire crew members with roles)
- [x] Battle system (NPC battles with loot & XP)
- [x] PvP battle system (attack other players)
- [x] Market/trading system (buy/sell goods)
- [x] Dynamic map with 15 Mediterranean locations
- [x] Alliance system (Ottoman, Spanish, Venetian, Independent)
- [x] Leaderboard with sorting options
- [x] Player movement on map with food consumption

#### Frontend (React + Tailwind + Shadcn)
- [x] Landing page with hero section and features
- [x] Google OAuth login flow
- [x] Dashboard with player stats overview
- [x] Ship management page with upgrades
- [x] Crew management with hire/fire functionality
- [x] Interactive Mediterranean map with clickable locations
- [x] Battle page (NPC and PvP modes)
- [x] Market page for trading goods
- [x] Leaderboard with multiple sorting options
- [x] Turkish/English language toggle
- [x] Dark theme with gold accents (pirate aesthetic)
- [x] Responsive mobile design

#### Game Mechanics
- [x] Ship stats: Hull, Sails, Cannons, Speed, Cargo
- [x] Crew roles: Topçu, Dümenci, Tamirci, Savaşçı
- [x] Resources: Gold, Food, Wood, Iron, Silk, Spice, Gems
- [x] Level & XP progression system
- [x] Reputation system
- [x] Location types: Port, Island, Danger Zone

## Prioritized Backlog

### P0 (Critical - Not Yet Implemented)
- [ ] Weather system affecting ship movement
- [ ] Real-time multiplayer PvP battles
- [ ] Story mode / quests
- [ ] Ship visual customization

### P1 (Important)  
- [ ] Clan/Guild system
- [ ] Seasonal events
- [ ] Achievement system
- [ ] Ship inventory expansion
- [ ] Different ship types to purchase

### P2 (Nice to Have)
- [ ] Sound effects and background music
- [ ] Battle animations
- [ ] Historical character encounters (Barbaros Hayreddin Paşa)
- [ ] Trading routes optimization
- [ ] Fleet management (multiple ships)
- [ ] Monetization: Cosmetic items, Battle Pass

## Technical Stack
- **Frontend**: React 19, Tailwind CSS, Shadcn/UI
- **Backend**: FastAPI, Python 3.11
- **Database**: MongoDB
- **Auth**: Emergent Google OAuth
- **Hosting**: Emergent Platform

## Next Tasks
1. Add weather effects to map
2. Implement story/quest system
3. Add sound effects
4. Create different ship types
5. Implement clan system
