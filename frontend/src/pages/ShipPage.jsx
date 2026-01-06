import { useState } from 'react';
import { useGame } from '../contexts/GameContext';
import { useTranslation } from '../i18n/translations';
import GameLayout from '../components/layout/GameLayout';
import { Button } from '../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import { toast } from 'sonner';
import { 
  Ship, 
  Shield, 
  Wind, 
  Target, 
  Wrench,
  Coins,
  Diamond,
  Package,
  ArrowUp,
  Check,
  Lock,
  Zap,
  Sparkles
} from 'lucide-react';

const ShipPage = () => {
  const { player, shipTypes, upgradeShip, repairShip, instantRepair, buyShip, selectShip, language } = useGame();
  const { t } = useTranslation(language);
  const [upgrading, setUpgrading] = useState(null);
  const [repairing, setRepairing] = useState(false);
  const [instantRepairing, setInstantRepairing] = useState(false);
  const [buying, setBuying] = useState(null);
  const [selecting, setSelecting] = useState(null);
  const [shopOpen, setShopOpen] = useState(false);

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
      const result = await repairShip();
      toast.success(language === 'tr' ? `Gemi tamir edildi! (${result.repair_cost} altın, ${result.wood_cost} kereste)` : `Ship repaired! (${result.repair_cost} gold, ${result.wood_cost} wood)`);
    } catch (error) {
      toast.error(error);
    } finally {
      setRepairing(false);
    }
  };

  const handleInstantRepair = async () => {
    setInstantRepairing(true);
    try {
      await instantRepair();
      toast.success(language === 'tr' ? 'Gemi anında tamir edildi!' : 'Ship instantly repaired!');
    } catch (error) {
      toast.error(error);
    } finally {
      setInstantRepairing(false);
    }
  };

  const handleBuyShip = async (shipType, currency) => {
    setBuying(shipType);
    try {
      await buyShip(shipType, currency);
      toast.success(language === 'tr' ? 'Gemi satın alındı!' : 'Ship purchased!');
    } catch (error) {
      toast.error(error);
    } finally {
      setBuying(null);
    }
  };

  const handleSelectShip = async (shipType) => {
    setSelecting(shipType);
    try {
      await selectShip(shipType);
      toast.success(language === 'tr' ? 'Gemi seçildi!' : 'Ship selected!');
    } catch (error) {
      toast.error(error);
    } finally {
      setSelecting(null);
    }
  };

  const hullProgress = (player.ship.hull / player.ship.max_hull) * 100;
  const cargoUsed = Object.values(player.inventory).reduce((a, b) => a + b, 0);
  const cargoProgress = (cargoUsed / player.ship.cargo_capacity) * 100;
  const needsRepair = player.ship.hull < player.ship.max_hull;

  const upgradeCosts = {
    hull: { gold: 500, wood: 30, iron: 20 },
    sails: { gold: 300, wood: 20 },
    cannons: { gold: 800, iron: 40 }
  };

  return (
    <GameLayout>
      <div className="space-y-8" data-testid="ship-page">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-amber-500/10 flex items-center justify-center">
              <Ship className="w-10 h-10 text-amber-500" />
            </div>
            <div>
              <h1 className="font-cinzel text-3xl font-bold text-white">{player.ship.name}</h1>
              <p className="text-slate-400">{t(`shipTypes.${player.ship.ship_type}`) || t(`shipTypes.kadirga`)}</p>
            </div>
          </div>
          
          <Dialog open={shopOpen} onOpenChange={setShopOpen}>
            <DialogTrigger asChild>
              <Button className="btn-pirate" data-testid="ship-shop-btn">
                <Sparkles className="w-5 h-5 mr-2" />
                {t('buyShip')}
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-slate-900 border-slate-800 max-w-4xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-cinzel text-2xl text-white">{t('availableShips')}</DialogTitle>
              </DialogHeader>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                {Object.entries(shipTypes).map(([key, ship]) => {
                  const owned = player.owned_ships?.includes(key);
                  const isCurrentShip = player.ship.ship_type === key;
                  const canBuyGold = ship.price_gold > 0 && player.gold >= ship.price_gold;
                  const canBuyDiamond = ship.price_diamond > 0 && player.diamonds >= ship.price_diamond;
                  
                  return (
                    <div 
                      key={key}
                      className={`p-4 rounded-xl border transition-all ${
                        owned ? 'bg-emerald-500/10 border-emerald-500/30' :
                        ship.is_legendary ? 'bg-amber-500/10 border-amber-500/30' :
                        ship.is_premium ? 'bg-purple-500/10 border-purple-500/30' :
                        'bg-slate-950 border-slate-800'
                      }`}
                      data-testid={`ship-${key}`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h3 className="font-cinzel text-lg font-semibold text-white">
                            {language === 'tr' ? ship.name_tr : ship.name_en}
                          </h3>
                          <div className="flex gap-2 mt-1">
                            {ship.is_legendary && (
                              <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 text-xs rounded">LEGENDARY</span>
                            )}
                            {ship.is_premium && !ship.is_legendary && (
                              <span className="px-2 py-0.5 bg-purple-500/20 text-purple-400 text-xs rounded">PREMIUM</span>
                            )}
                            {owned && (
                              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-xs rounded flex items-center gap-1">
                                <Check className="w-3 h-3" /> {language === 'tr' ? 'Sahip' : 'Owned'}
                              </span>
                            )}
                          </div>
                        </div>
                        <Ship className={`w-10 h-10 ${ship.is_legendary ? 'text-amber-500' : ship.is_premium ? 'text-purple-500' : 'text-slate-400'}`} />
                      </div>
                      
                      <div className="grid grid-cols-3 gap-2 text-sm mb-4">
                        <div className="text-center p-2 bg-slate-900/50 rounded">
                          <p className="text-slate-500">{t('hull')}</p>
                          <p className="text-white font-bold">{ship.max_hull}</p>
                        </div>
                        <div className="text-center p-2 bg-slate-900/50 rounded">
                          <p className="text-slate-500">{t('cannons')}</p>
                          <p className="text-white font-bold">{ship.cannons}</p>
                        </div>
                        <div className="text-center p-2 bg-slate-900/50 rounded">
                          <p className="text-slate-500">{t('speed')}</p>
                          <p className="text-white font-bold">{ship.speed}</p>
                        </div>
                      </div>
                      
                      {owned ? (
                        <Button
                          onClick={() => handleSelectShip(key)}
                          disabled={isCurrentShip || selecting === key}
                          className={isCurrentShip ? 'w-full bg-emerald-600' : 'w-full btn-secondary'}
                          data-testid={`select-${key}`}
                        >
                          {isCurrentShip ? (
                            <><Check className="w-4 h-4 mr-2" /> {language === 'tr' ? 'Aktif' : 'Active'}</>
                          ) : selecting === key ? '...' : t('selectShip')}
                        </Button>
                      ) : (
                        <div className="flex gap-2">
                          {ship.price_gold > 0 && (
                            <Button
                              onClick={() => handleBuyShip(key, 'gold')}
                              disabled={!canBuyGold || buying === key}
                              className={`flex-1 ${canBuyGold ? 'bg-amber-600 hover:bg-amber-500' : 'bg-slate-700'}`}
                              data-testid={`buy-gold-${key}`}
                            >
                              <Coins className="w-4 h-4 mr-1" />
                              {ship.price_gold}
                            </Button>
                          )}
                          {ship.price_diamond > 0 && (
                            <Button
                              onClick={() => handleBuyShip(key, 'diamond')}
                              disabled={!canBuyDiamond || buying === key}
                              className={`flex-1 ${canBuyDiamond ? 'bg-cyan-600 hover:bg-cyan-500' : 'bg-slate-700'}`}
                              data-testid={`buy-diamond-${key}`}
                            >
                              <Diamond className="w-4 h-4 mr-1" />
                              {ship.price_diamond}
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </DialogContent>
          </Dialog>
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
              
              {needsRepair && (
                <div className="flex gap-2">
                  <Button
                    onClick={handleRepair}
                    disabled={repairing}
                    className="btn-secondary flex-1"
                    data-testid="repair-ship-btn"
                  >
                    <Wrench className="w-4 h-4 mr-2" />
                    {repairing ? '...' : t('repair')}
                  </Button>
                  <Button
                    onClick={handleInstantRepair}
                    disabled={instantRepairing || player.diamonds < 5}
                    className="bg-cyan-600 hover:bg-cyan-500 text-white"
                    data-testid="instant-repair-btn"
                  >
                    <Zap className="w-4 h-4 mr-1" />
                    <Diamond className="w-4 h-4 mr-1" />5
                  </Button>
                </div>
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

        {/* Owned Ships */}
        {player.owned_ships?.length > 1 && (
          <div className="card-game">
            <h2 className="font-cinzel text-xl font-semibold text-white mb-4">{t('ownedShips')}</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {player.owned_ships.map((shipType) => {
                const ship = shipTypes[shipType];
                if (!ship) return null;
                const isActive = player.ship.ship_type === shipType;
                
                return (
                  <button
                    key={shipType}
                    onClick={() => !isActive && handleSelectShip(shipType)}
                    disabled={isActive || selecting === shipType}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      isActive ? 'bg-amber-500/10 border-amber-500/50' : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                    data-testid={`owned-ship-${shipType}`}
                  >
                    <Ship className={`w-8 h-8 mb-2 ${isActive ? 'text-amber-500' : 'text-slate-400'}`} />
                    <p className="font-semibold text-white text-sm">
                      {language === 'tr' ? ship.name_tr : ship.name_en}
                    </p>
                    {isActive && (
                      <span className="text-xs text-amber-500">{language === 'tr' ? 'Aktif' : 'Active'}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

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
