import { useState } from 'react';
import { useGame } from '../contexts/GameContext';
import { useTranslation } from '../i18n/translations';
import GameLayout from '../components/layout/GameLayout';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { toast } from 'sonner';
import { 
  Ship, 
  Shield, 
  Wind, 
  Target, 
  Wrench,
  Coins,
  Package,
  ArrowUp
} from 'lucide-react';

const ShipPage = () => {
  const { player, upgradeShip, repairShip, language } = useGame();
  const { t } = useTranslation(language);
  const [upgrading, setUpgrading] = useState(null);
  const [repairing, setRepairing] = useState(false);

  if (!player) {
    return (
      <GameLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </GameLayout>
    );
  }

  const handleUpgrade = async (type) => {
    setUpgrading(type);
    try {
      await upgradeShip(type);
      toast.success(language === 'tr' ? 'Gemi geliştirildi!' : 'Ship upgraded!');
    } catch (error) {
      toast.error(error);
    } finally {
      setUpgrading(null);
    }
  };

  const handleRepair = async () => {
    setRepairing(true);
    try {
      await repairShip();
      toast.success(language === 'tr' ? 'Gemi tamir edildi!' : 'Ship repaired!');
    } catch (error) {
      toast.error(error);
    } finally {
      setRepairing(false);
    }
  };

  const hullProgress = (player.ship.hull / player.ship.max_hull) * 100;
  const cargoUsed = Object.values(player.inventory).reduce((a, b) => a + b, 0);
  const cargoProgress = (cargoUsed / player.ship.cargo_capacity) * 100;

  const upgradeCosts = {
    hull: { gold: 500, wood: 30, iron: 20 },
    sails: { gold: 300, wood: 20 },
    cannons: { gold: 800, iron: 40 }
  };

  return (
    <GameLayout>
      <div className="space-y-8" data-testid="ship-page">
        {/* Header */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-amber-500/10 flex items-center justify-center">
            <Ship className="w-10 h-10 text-amber-500" />
          </div>
          <div>
            <h1 className="font-cinzel text-3xl font-bold text-white">{player.ship.name}</h1>
            <p className="text-slate-400">{t('ship')}</p>
          </div>
        </div>

        {/* Ship Visualization */}
        <div className="card-game relative overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <img 
              src="https://images.unsplash.com/photo-1724880713703-469fec3eebf1?crop=entropy&cs=srgb&fm=jpg&q=85"
              alt="Ship"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-8 p-4">
            {/* Hull Status */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <Shield className="w-6 h-6 text-emerald-500" />
                <h2 className="font-cinzel text-xl font-semibold text-white">{t('hull')}</h2>
              </div>
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-400">{t('hull')}</span>
                  <span className="text-white">{player.ship.hull} / {player.ship.max_hull}</span>
                </div>
                <div className="h-4 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-500 ${
                      hullProgress > 50 ? 'bg-emerald-500' : hullProgress > 25 ? 'bg-amber-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${hullProgress}%` }}
                  />
                </div>
              </div>
              
              {player.ship.hull < player.ship.max_hull && (
                <Button
                  onClick={handleRepair}
                  disabled={repairing}
                  className="btn-secondary w-full"
                  data-testid="repair-ship-btn"
                >
                  <Wrench className="w-4 h-4 mr-2" />
                  {repairing ? '...' : t('repair')}
                </Button>
              )}
            </div>

            {/* Cargo Status */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <Package className="w-6 h-6 text-blue-500" />
                <h2 className="font-cinzel text-xl font-semibold text-white">{t('cargoCapacity')}</h2>
              </div>
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-400">{t('inventory')}</span>
                  <span className="text-white">{cargoUsed} / {player.ship.cargo_capacity}</span>
                </div>
                <div className="h-4 bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-500 transition-all duration-500"
                    style={{ width: `${cargoProgress}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats & Upgrades */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Hull Upgrade */}
          <div className="card-game" data-testid="hull-upgrade-card">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Shield className="w-8 h-8 text-emerald-500" />
                <div>
                  <h3 className="font-semibold text-white">{t('hull')}</h3>
                  <p className="text-sm text-slate-500">{t('upgradeHull')}</p>
                </div>
              </div>
              <span className="text-3xl font-bold text-white">{player.ship.max_hull}</span>
            </div>
            
            <div className="space-y-2 mb-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">{t('gold')}</span>
                <span className={player.gold >= upgradeCosts.hull.gold ? 'text-emerald-500' : 'text-red-500'}>
                  {upgradeCosts.hull.gold}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">{t('items.wood')}</span>
                <span className={player.inventory.wood >= upgradeCosts.hull.wood ? 'text-emerald-500' : 'text-red-500'}>
                  {upgradeCosts.hull.wood}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">{t('items.iron')}</span>
                <span className={player.inventory.iron >= upgradeCosts.hull.iron ? 'text-emerald-500' : 'text-red-500'}>
                  {upgradeCosts.hull.iron}
                </span>
              </div>
            </div>
            
            <Button
              onClick={() => handleUpgrade('hull')}
              disabled={upgrading === 'hull'}
              className="btn-pirate w-full"
              data-testid="upgrade-hull-btn"
            >
              <ArrowUp className="w-4 h-4 mr-2" />
              {upgrading === 'hull' ? '...' : t('upgrade')}
            </Button>
          </div>

          {/* Sails Upgrade */}
          <div className="card-game" data-testid="sails-upgrade-card">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Wind className="w-8 h-8 text-blue-500" />
                <div>
                  <h3 className="font-semibold text-white">{t('sails')}</h3>
                  <p className="text-sm text-slate-500">{t('upgradeSails')}</p>
                </div>
              </div>
              <span className="text-3xl font-bold text-white">{player.ship.sails}</span>
            </div>
            
            <div className="space-y-2 mb-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">{t('gold')}</span>
                <span className={player.gold >= upgradeCosts.sails.gold ? 'text-emerald-500' : 'text-red-500'}>
                  {upgradeCosts.sails.gold}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">{t('items.wood')}</span>
                <span className={player.inventory.wood >= upgradeCosts.sails.wood ? 'text-emerald-500' : 'text-red-500'}>
                  {upgradeCosts.sails.wood}
                </span>
              </div>
            </div>
            
            <Button
              onClick={() => handleUpgrade('sails')}
              disabled={upgrading === 'sails'}
              className="btn-pirate w-full"
              data-testid="upgrade-sails-btn"
            >
              <ArrowUp className="w-4 h-4 mr-2" />
              {upgrading === 'sails' ? '...' : t('upgrade')}
            </Button>
          </div>

          {/* Cannons Upgrade */}
          <div className="card-game" data-testid="cannons-upgrade-card">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Target className="w-8 h-8 text-red-500" />
                <div>
                  <h3 className="font-semibold text-white">{t('cannons')}</h3>
                  <p className="text-sm text-slate-500">{t('upgradeCannons')}</p>
                </div>
              </div>
              <span className="text-3xl font-bold text-white">{player.ship.cannons}</span>
            </div>
            
            <div className="space-y-2 mb-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">{t('gold')}</span>
                <span className={player.gold >= upgradeCosts.cannons.gold ? 'text-emerald-500' : 'text-red-500'}>
                  {upgradeCosts.cannons.gold}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">{t('items.iron')}</span>
                <span className={player.inventory.iron >= upgradeCosts.cannons.iron ? 'text-emerald-500' : 'text-red-500'}>
                  {upgradeCosts.cannons.iron}
                </span>
              </div>
            </div>
            
            <Button
              onClick={() => handleUpgrade('cannons')}
              disabled={upgrading === 'cannons'}
              className="btn-pirate w-full"
              data-testid="upgrade-cannons-btn"
            >
              <ArrowUp className="w-4 h-4 mr-2" />
              {upgrading === 'cannons' ? '...' : t('upgrade')}
            </Button>
          </div>
        </div>

        {/* Ship Stats Summary */}
        <div className="card-game">
          <h2 className="font-cinzel text-xl font-semibold text-white mb-6">{t('yourStats')}</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-white">{player.ship.speed}</p>
              <p className="text-sm text-slate-500 uppercase">{t('speed')}</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-white">{player.ship.cannon_damage}</p>
              <p className="text-sm text-slate-500 uppercase">{language === 'tr' ? 'Top Hasarı' : 'Cannon DMG'}</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-white">{player.ship.crew_capacity}</p>
              <p className="text-sm text-slate-500 uppercase">{t('crewCapacity')}</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-white">{player.ship.cargo_capacity}</p>
              <p className="text-sm text-slate-500 uppercase">{t('cargoCapacity')}</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-amber-500">{player.gold}</p>
              <p className="text-sm text-slate-500 uppercase">{t('gold')}</p>
            </div>
          </div>
        </div>
      </div>
    </GameLayout>
  );
};

export default ShipPage;
