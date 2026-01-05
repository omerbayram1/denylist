# Akdeniz Korsanları - PRD (Product Requirements Document)

## Original Problem Statement
16. yüzyıl Akdeniz'inde geçen tarihi bir korsan simülasyonu tarayıcı tabanlı oyun. Oyuncu küçük bir tekneyle başlayarak Osmanlı, İspanyol, Venedik ve diğer devletlerin gemilerine saldıran bir korsan kaptanı.

## User Personas
1. **Casual Gamer**: Hızlı oturumlarla eğlenmek isteyen oyuncu
2. **Strategy Enthusiast**: Derin mekanikler ve uzun vadeli ilerleme arayan oyuncu  
3. **History Buff**: Tarihi doğruluk ve Akdeniz tarihi ile ilgilenen oyuncu
4. **Competitive Player**: PvP ve sıralama tabloları ile rekabet etmek isteyen oyuncu
5. **Admin**: kordugumm42@gmail.com - Oyun yönetimi ve oyuncu desteği

## Core Requirements (Static)
- Tarayıcı tabanlı HTML5 oyun
- Responsive tasarım (mobil uyumlu)
- Düşük sistem gereksinimleri
- Türkçe ve İngilizce dil desteği
- E-posta/şifre ve Google OAuth ile kullanıcı kayıt ve giriş sistemi
- Admin panel (kordugumm42@gmail.com için)

## What's Been Implemented ✅

### Phase 1 - MVP (Completed: January 2025)

#### Authentication System
- [x] E-posta/şifre ile kayıt ve giriş
- [x] Google OAuth ile giriş (Emergent Auth)
- [x] Session yönetimi
- [x] Şifre hash'leme (bcrypt)

#### Admin Panel (kordugumm42@gmail.com)
- [x] Oyun istatistikleri görüntüleme
- [x] Tüm oyuncuları listeleme
- [x] Oyunculara altın, elmas, gemi hediye etme
- [x] Oyuncu banlama/ban kaldırma
- [x] Top oyuncular listesi

#### Premium Currency - Elmas (Diamond) System
- [x] Elmas para birimi eklendi
- [x] Dashboard ve sidebar'da elmas gösterimi
- [x] Anında tamir (5 elmas)
- [x] Premium gemi satın alma
- [x] Savaşlardan elmas drop şansı

#### Ship System - 5 Gemi Tipi
- [x] Kadırga (Galley) - Başlangıç gemisi
- [x] Kalyon (Galleon) - 5000 altın / 50 elmas
- [x] Fırkateyn (Frigate) - 10000 altın / 100 elmas
- [x] Korsan Gemisi (Pirate Ship) - 200 elmas (Premium)
- [x] Amiral Gemisi (Admiral Ship) - 500 elmas (Legendary)
- [x] Gemi satın alma ve seçme
- [x] Gemi geliştirme (gövde, yelken, top)
- [x] Gemi tamir (altın+kereste veya anında elmas)

#### Battle System
- [x] Canvas tabanlı 2D savaş animasyonu
- [x] Düşman seçme sistemi
- [x] NPC savaşları (farklı düşman tipleri)
- [x] PvP savaşları
- [x] Boss düşmanlar (%10 spawn şansı)
- [x] Savaş log sistemi
- [x] Ganimet ve XP kazanma

#### Backend (FastAPI + MongoDB)
- [x] Emergent Google OAuth Authentication
- [x] E-posta/şifre Authentication (bcrypt)
- [x] User & Player models with full CRUD
- [x] Ship management system (upgrade, repair, buy, select)
- [x] Crew management (hire, fire crew members with roles)
- [x] Battle system (NPC & PvP)
- [x] Market/trading system
- [x] Dynamic map with 15 Mediterranean locations
- [x] Alliance system
- [x] Leaderboard
- [x] Admin endpoints

#### Frontend (React + Tailwind + Shadcn)
- [x] Landing page with hero section and features
- [x] Login page (email/password + Google)
- [x] Dashboard with player stats
- [x] Ship management with purchase dialog
- [x] Crew management
- [x] Interactive Mediterranean map
- [x] Battle page with canvas animation
- [x] Market page for trading
- [x] Leaderboard
- [x] Admin panel
- [x] Turkish/English language toggle
- [x] Dark theme with gold accents

## Prioritized Backlog

### P0 (Critical - Not Yet Implemented)
- [ ] E-posta doğrulama sistemi
- [ ] Three.js ile tam 3D savaş
- [ ] Weather system affecting ship movement
- [ ] Real-time multiplayer PvP battles

### P1 (Important)  
- [ ] Story mode / quests
- [ ] Clan/Guild system
- [ ] Seasonal events
- [ ] Achievement system
- [ ] Ship visual customization (skins)

### P2 (Nice to Have)
- [ ] Sound effects and background music
- [ ] Historical character encounters (Barbaros Hayreddin Paşa)
- [ ] Trading routes optimization
- [ ] Fleet management (multiple ships)
- [ ] Battle Pass system

## Technical Stack
- **Frontend**: React 19, Tailwind CSS, Shadcn/UI
- **Backend**: FastAPI, Python 3.11, bcrypt
- **Database**: MongoDB
- **Auth**: E-posta/şifre + Emergent Google OAuth
- **Hosting**: Emergent Platform

## Admin Access
- Email: kordugumm42@gmail.com
- Features: Gift gold/diamonds/ships, ban/unban players, view stats

## Next Tasks
1. Implement Three.js 3D battle system
2. Add weather effects to map
3. Implement story/quest system
4. Add sound effects
5. Create clan system
