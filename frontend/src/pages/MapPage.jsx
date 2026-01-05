import { useState, useEffect } from 'react';
import { useGame } from '../contexts/GameContext';
import { useTranslation } from '../i18n/translations';
import GameLayout from '../components/layout/GameLayout';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import { 
  Map as MapIcon, 
  Anchor, 
  Ship,
  AlertTriangle,
  Compass,
  Navigation
} from 'lucide-react';

const MapPage = () => {
  const { player, locations, fetchLocations, movePlayer, language } = useGame();
  const { t } = useTranslation(language);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    fetchLocations();
  }, [fetchLocations]);

  if (!player) {
    return (
      <GameLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </GameLayout>
    );
  }

  const handleMove = async () => {
    if (!selectedLocation) return;
    
    setMoving(true);
    try {
      const result = await movePlayer(selectedLocation.x, selectedLocation.y);
      
      if (result.event?.type === 'arrived') {
        toast.success(
          language === 'tr' 
            ? `${selectedLocation.name}'a ulaştınız!` 
            : `Arrived at ${selectedLocation.name_en}!`
        );
      } else if (result.event?.type === 'encounter') {
        toast.warning(
          language === 'tr' 
            ? 'Düşman gemisi görüldü!' 
            : 'Enemy ship spotted!'
        );
      } else {
        toast.success(
          language === 'tr' 
            ? `${result.food_consumed} yiyecek harcandı` 
            : `${result.food_consumed} food consumed`
        );
      }
      setSelectedLocation(null);
    } catch (error) {
      toast.error(error);
    } finally {
      setMoving(false);
    }
  };

  const getLocationColor = (type, alliance) => {
    if (type === 'danger_zone') return 'bg-red-500';
    if (type === 'island') return 'bg-emerald-500';
    
    switch (alliance) {
      case 'ottoman': return 'bg-red-600';
      case 'spanish': return 'bg-yellow-500';
      case 'venetian': return 'bg-blue-500';
      default: return 'bg-slate-400';
    }
  };

  const getDistance = (loc) => {
    const dx = loc.x - player.position.x;
    const dy = loc.y - player.position.y;
    return Math.round(Math.sqrt(dx * dx + dy * dy));
  };

  return (
    <GameLayout>
      <div className="space-y-6" data-testid="map-page">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <MapIcon className="w-10 h-10 text-blue-500" />
            </div>
            <div>
              <h1 className="font-cinzel text-3xl font-bold text-white">{t('map')}</h1>
              <p className="text-slate-400">
                {t('currentLocation')}: ({Math.round(player.position.x)}, {Math.round(player.position.y)})
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="stat-panel">
              <span className="text-sm text-slate-500">{t('items.food')}</span>
              <span className="text-xl font-bold text-amber-500">{player.inventory.food}</span>
            </div>
          </div>
        </div>

        {/* Map Container */}
        <div className="card-game p-0 overflow-hidden">
          <div 
            className="relative w-full h-[500px] md:h-[600px] map-container"
            style={{
              backgroundImage: `url('https://images.unsplash.com/photo-1730317196374-5209e38e4e40?crop=entropy&cs=srgb&fm=jpg&q=85')`,
              backgroundSize: 'cover',
              backgroundPosition: 'center'
            }}
            data-testid="game-map"
          >
            {/* Dark Overlay */}
            <div className="absolute inset-0 bg-slate-950/60" />
            
            {/* Grid Lines */}
            <div className="absolute inset-0 opacity-10">
              <div className="w-full h-full" style={{
                backgroundImage: 'linear-gradient(to right, #80808040 1px, transparent 1px), linear-gradient(to bottom, #80808040 1px, transparent 1px)',
                backgroundSize: '50px 50px'
              }} />
            </div>

            {/* Locations */}
            {locations.map((loc) => {
              const isSelected = selectedLocation?.location_id === loc.location_id;
              const distance = getDistance(loc);
              
              return (
                <div
                  key={loc.location_id}
                  className={`
                    absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer
                    transition-all duration-300 z-10
                    ${isSelected ? 'scale-150' : 'hover:scale-125'}
                  `}
                  style={{ left: `${(loc.x / 800) * 100}%`, top: `${(loc.y / 500) * 100}%` }}
                  onClick={() => setSelectedLocation(loc)}
                  data-testid={`location-${loc.location_id}`}
                >
                  <div className={`
                    w-4 h-4 rounded-full ${getLocationColor(loc.type, loc.alliance)}
                    ${loc.type === 'danger_zone' ? 'animate-pulse' : ''}
                    ${isSelected ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900' : ''}
                  `} />
                  
                  {/* Label */}
                  <div className={`
                    absolute left-1/2 -translate-x-1/2 mt-2 whitespace-nowrap
                    text-xs font-medium px-2 py-1 rounded bg-slate-900/90
                    ${isSelected ? 'text-amber-500' : 'text-white'}
                  `}>
                    {language === 'tr' ? loc.name : loc.name_en}
                  </div>
                </div>
              );
            })}

            {/* Player Ship */}
            <div
              className="absolute transform -translate-x-1/2 -translate-y-1/2 z-20 animate-float"
              style={{ 
                left: `${(player.position.x / 800) * 100}%`, 
                top: `${(player.position.y / 500) * 100}%` 
              }}
              data-testid="player-ship"
            >
              <div className="relative">
                <Ship className="w-8 h-8 text-amber-500 drop-shadow-lg" />
                <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-xs font-bold text-amber-500 whitespace-nowrap bg-slate-900/80 px-2 py-0.5 rounded">
                  {player.name}
                </div>
              </div>
            </div>

            {/* Travel Line */}
            {selectedLocation && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none z-5">
                <line
                  x1={`${(player.position.x / 800) * 100}%`}
                  y1={`${(player.position.y / 500) * 100}%`}
                  x2={`${(selectedLocation.x / 800) * 100}%`}
                  y2={`${(selectedLocation.y / 500) * 100}%`}
                  stroke="#f59e0b"
                  strokeWidth="2"
                  strokeDasharray="8 4"
                  className="animate-pulse"
                />
              </svg>
            )}
          </div>
        </div>

        {/* Selected Location Info */}
        {selectedLocation && (
          <div className="card-game" data-testid="location-info">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className={`
                  w-12 h-12 rounded-xl flex items-center justify-center
                  ${selectedLocation.type === 'port' ? 'bg-amber-500/20' : ''}
                  ${selectedLocation.type === 'island' ? 'bg-emerald-500/20' : ''}
                  ${selectedLocation.type === 'danger_zone' ? 'bg-red-500/20' : ''}
                `}>
                  {selectedLocation.type === 'port' && <Anchor className="w-6 h-6 text-amber-500" />}
                  {selectedLocation.type === 'island' && <Compass className="w-6 h-6 text-emerald-500" />}
                  {selectedLocation.type === 'danger_zone' && <AlertTriangle className="w-6 h-6 text-red-500" />}
                </div>
                <div>
                  <h3 className="font-cinzel text-xl font-semibold text-white">
                    {language === 'tr' ? selectedLocation.name : selectedLocation.name_en}
                  </h3>
                  <p className="text-sm text-slate-400">
                    {t(selectedLocation.type)} 
                    {selectedLocation.alliance && ` • ${t(`alliances.${selectedLocation.alliance}`)}`}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-sm text-slate-400">{language === 'tr' ? 'Mesafe' : 'Distance'}</p>
                  <p className="text-xl font-bold text-white">{getDistance(selectedLocation)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-400">{language === 'tr' ? 'Yiyecek Maliyeti' : 'Food Cost'}</p>
                  <p className="text-xl font-bold text-amber-500">{Math.floor(getDistance(selectedLocation) / 50) + 1}</p>
                </div>
                <Button
                  onClick={handleMove}
                  disabled={moving}
                  className="btn-pirate"
                  data-testid="travel-btn"
                >
                  <Navigation className="w-5 h-5 mr-2" />
                  {moving ? '...' : t('travelTo')}
                </Button>
              </div>
            </div>

            {/* Market Prices (if port) */}
            {selectedLocation.type === 'port' && selectedLocation.market_prices && (
              <div className="mt-6 pt-6 border-t border-slate-800">
                <h4 className="text-sm text-slate-400 uppercase tracking-wider mb-4">
                  {language === 'tr' ? 'Pazar Fiyatları' : 'Market Prices'}
                </h4>
                <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
                  {Object.entries(selectedLocation.market_prices).map(([item, price]) => (
                    <div key={item} className="text-center">
                      <p className="text-sm text-slate-500">{t(`items.${item}`)}</p>
                      <p className="text-lg font-bold text-amber-500">{price}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Legend */}
        <div className="card-game">
          <h3 className="text-sm text-slate-400 uppercase tracking-wider mb-4">
            {language === 'tr' ? 'Harita Göstergesi' : 'Map Legend'}
          </h3>
          <div className="flex flex-wrap gap-6">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-600" />
              <span className="text-sm text-slate-400">{t('alliances.ottoman')}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <span className="text-sm text-slate-400">{t('alliances.spanish')}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500" />
              <span className="text-sm text-slate-400">{t('alliances.venetian')}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="text-sm text-slate-400">{t('island')}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
              <span className="text-sm text-slate-400">{t('dangerZone')}</span>
            </div>
          </div>
        </div>
      </div>
    </GameLayout>
  );
};

export default MapPage;
