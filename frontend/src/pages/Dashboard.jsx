import { useGame } from '../contexts/GameContext';
import { useTranslation } from '../i18n/translations';
import GameLayout from '../components/layout/GameLayout';
import { Progress } from '../components/ui/progress';
import { 
  Coins, 
  Star, 
  TrendingUp, 
  Sword, 
  Shield, 
  Ship,
  Anchor,
  Users,
  Package,
  Diamond
} from 'lucide-react';

const Dashboard = () => {
  const { player, language } = useGame();
  const { t } = useTranslation(language);

  if (!player) {
    return (
      <GameLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </GameLayout>
    );
  }

  const expProgress = (player.experience / (player.level * 100)) * 100;
  const hullProgress = (player.ship.hull / player.ship.max_hull) * 100;

  return (
    <GameLayout>
      <div className="space-y-8" data-testid="player-dashboard">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="font-cinzel text-3xl md:text-4xl font-bold text-white">
              {t('welcomeCaptain')}, <span className="text-amber-500">{player.name}</span>
            </h1>
            <p className="text-slate-400 mt-1">
              {player.alliance 
                ? `${t(`alliances.${player.alliance}`)} ${t('alliance')}` 
                : t('alliances.independent')
              }
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="stat-panel" data-testid="gold-display">
              <div className="flex items-center gap-2">
                <Coins className="w-6 h-6 text-amber-500" />
                <span className="text-2xl font-bold text-amber-500">{player.gold}</span>
              </div>
              <span className="text-xs text-slate-500 uppercase tracking-wider">{t('gold')}</span>
            </div>
            
            <div className="stat-panel" data-testid="diamonds-display">
              <div className="flex items-center gap-2">
                <Diamond className="w-6 h-6 text-cyan-500" />
                <span className="text-2xl font-bold text-cyan-500">{player.diamonds}</span>
              </div>
              <span className="text-xs text-slate-500 uppercase tracking-wider">{t('diamonds')}</span>
            </div>
            
            <div className="stat-panel" data-testid="reputation-display">
              <div className="flex items-center gap-2">
                <Star className="w-6 h-6 text-purple-500" />
                <span className="text-2xl font-bold text-purple-500">{player.reputation}</span>
              </div>
              <span className="text-xs text-slate-500 uppercase tracking-wider">{t('reputation')}</span>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Level Card */}
          <div className="card-game" data-testid="level-card">
            <div className="flex items-center justify-between mb-4">
              <TrendingUp className="w-8 h-8 text-emerald-500" />
              <span className="text-3xl font-bold text-white">{player.level}</span>
            </div>
            <h3 className="text-slate-400 text-sm uppercase tracking-wider mb-2">{t('level')}</h3>
            <Progress value={expProgress} className="h-2 bg-slate-800" />
            <p className="text-xs text-slate-500 mt-2">
              {player.experience} / {player.level * 100} XP
            </p>
          </div>

          {/* Battles Won */}
          <div className="card-game" data-testid="battles-won-card">
            <div className="flex items-center justify-between mb-4">
              <Sword className="w-8 h-8 text-red-500" />
              <span className="text-3xl font-bold text-white">{player.battles_won}</span>
            </div>
            <h3 className="text-slate-400 text-sm uppercase tracking-wider">{t('battlesWon')}</h3>
          </div>

          {/* Battles Lost */}
          <div className="card-game" data-testid="battles-lost-card">
            <div className="flex items-center justify-between mb-4">
              <Shield className="w-8 h-8 text-slate-500" />
              <span className="text-3xl font-bold text-white">{player.battles_lost}</span>
            </div>
            <h3 className="text-slate-400 text-sm uppercase tracking-wider">{t('battlesLost')}</h3>
          </div>

          {/* Total Loot */}
          <div className="card-game" data-testid="total-loot-card">
            <div className="flex items-center justify-between mb-4">
              <Coins className="w-8 h-8 text-amber-500" />
              <span className="text-3xl font-bold text-white">{player.total_loot}</span>
            </div>
            <h3 className="text-slate-400 text-sm uppercase tracking-wider">{t('totalLoot')}</h3>
          </div>
        </div>

        {/* Ship & Crew Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Ship Status */}
          <div className="card-game" data-testid="ship-overview">
            <div className="flex items-center gap-3 mb-6">
              <Ship className="w-6 h-6 text-amber-500" />
              <h2 className="font-cinzel text-xl font-semibold text-white">{player.ship.name}</h2>
            </div>
            
            <div className="space-y-4">
              {/* Hull */}
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-slate-400">{t('hull')}</span>
                  <span className="text-white">{player.ship.hull} / {player.ship.max_hull}</span>
                </div>
                <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-500 ${
                      hullProgress > 50 ? 'bg-emerald-500' : hullProgress > 25 ? 'bg-amber-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${hullProgress}%` }}
                  />
                </div>
              </div>
              
              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-800">
                <div className="text-center">
                  <p className="text-2xl font-bold text-white">{player.ship.sails}</p>
                  <p className="text-xs text-slate-500 uppercase">{t('sails')}</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-white">{player.ship.cannons}</p>
                  <p className="text-xs text-slate-500 uppercase">{t('cannons')}</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-white">{player.ship.speed}</p>
                  <p className="text-xs text-slate-500 uppercase">{t('speed')}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Crew & Inventory */}
          <div className="card-game" data-testid="crew-inventory-overview">
            <div className="grid grid-cols-2 gap-6">
              {/* Crew */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Users className="w-5 h-5 text-blue-500" />
                  <h3 className="font-semibold text-white">{t('crew')}</h3>
                </div>
                <p className="text-3xl font-bold text-white mb-1">{player.crew.length}</p>
                <p className="text-sm text-slate-500">/ {player.ship.crew_capacity} {t('crewCapacity')}</p>
              </div>
              
              {/* Inventory */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Package className="w-5 h-5 text-emerald-500" />
                  <h3 className="font-semibold text-white">{t('inventory')}</h3>
                </div>
                <div className="space-y-2">
                  {Object.entries(player.inventory).slice(0, 4).map(([item, qty]) => (
                    <div key={item} className="flex justify-between text-sm">
                      <span className="text-slate-400">{t(`items.${item}`)}</span>
                      <span className="text-white font-medium">{qty}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <a 
            href="/battle" 
            className="card-game text-center hover:border-red-500/50 transition-colors group"
            data-testid="quick-battle"
          >
            <Sword className="w-10 h-10 text-red-500 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-white font-medium">{t('battle')}</span>
          </a>
          
          <a 
            href="/map" 
            className="card-game text-center hover:border-blue-500/50 transition-colors group"
            data-testid="quick-map"
          >
            <Anchor className="w-10 h-10 text-blue-500 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-white font-medium">{t('map')}</span>
          </a>
          
          <a 
            href="/market" 
            className="card-game text-center hover:border-emerald-500/50 transition-colors group"
            data-testid="quick-market"
          >
            <Coins className="w-10 h-10 text-emerald-500 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-white font-medium">{t('market')}</span>
          </a>
          
          <a 
            href="/ship" 
            className="card-game text-center hover:border-amber-500/50 transition-colors group"
            data-testid="quick-ship"
          >
            <Ship className="w-10 h-10 text-amber-500 mx-auto mb-2 group-hover:scale-110 transition-transform" />
            <span className="text-white font-medium">{t('ship')}</span>
          </a>
        </div>
      </div>
    </GameLayout>
  );
};

export default Dashboard;
