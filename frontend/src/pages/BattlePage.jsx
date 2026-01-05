import { useState, useEffect } from 'react';
import { useGame } from '../contexts/GameContext';
import { useTranslation } from '../i18n/translations';
import GameLayout from '../components/layout/GameLayout';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import { 
  Sword, 
  Shield,
  Target,
  Coins,
  Skull,
  Trophy,
  Zap,
  Users
} from 'lucide-react';

const BattlePage = () => {
  const { player, battleNPC, battlePvP, fetchPvPTargets, language } = useGame();
  const { t } = useTranslation(language);
  const [battling, setBattling] = useState(false);
  const [battleResult, setBattleResult] = useState(null);
  const [pvpTargets, setPvpTargets] = useState([]);
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [battleMode, setBattleMode] = useState('npc'); // 'npc' or 'pvp'

  useEffect(() => {
    if (battleMode === 'pvp') {
      loadPvPTargets();
    }
  }, [battleMode]);

  const loadPvPTargets = async () => {
    setLoadingTargets(true);
    try {
      const targets = await fetchPvPTargets();
      setPvpTargets(targets);
    } catch (error) {
      console.error('Failed to load targets:', error);
    } finally {
      setLoadingTargets(false);
    }
  };

  if (!player) {
    return (
      <GameLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </GameLayout>
    );
  }

  const handleNPCBattle = async () => {
    setBattling(true);
    setBattleResult(null);
    try {
      const result = await battleNPC();
      setBattleResult({ ...result, type: 'npc' });
      
      if (result.victory) {
        toast.success(language === 'tr' ? 'Zafer! Ganimet toplandı!' : 'Victory! Loot collected!');
      } else {
        toast.error(language === 'tr' ? 'Yenildin!' : 'You were defeated!');
      }
    } catch (error) {
      toast.error(error);
    } finally {
      setBattling(false);
    }
  };

  const handlePvPBattle = async (targetId) => {
    setBattling(true);
    setBattleResult(null);
    try {
      const result = await battlePvP(targetId);
      setBattleResult({ ...result, type: 'pvp' });
      
      if (result.victory) {
        toast.success(language === 'tr' ? 'PvP Zaferi!' : 'PvP Victory!');
      } else {
        toast.error(language === 'tr' ? 'PvP Yenilgisi!' : 'PvP Defeat!');
      }
      
      // Refresh targets
      loadPvPTargets();
    } catch (error) {
      toast.error(error);
    } finally {
      setBattling(false);
    }
  };

  const hullProgress = (player.ship.hull / player.ship.max_hull) * 100;
  const isShipDestroyed = player.ship.hull <= 0;

  return (
    <GameLayout>
      <div className="space-y-8" data-testid="battle-page">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-red-500/10 flex items-center justify-center">
              <Sword className="w-10 h-10 text-red-500" />
            </div>
            <div>
              <h1 className="font-cinzel text-3xl font-bold text-white">{t('battle')}</h1>
              <p className="text-slate-400">
                {language === 'tr' ? 'Düşmanlarına meydan oku' : 'Challenge your enemies'}
              </p>
            </div>
          </div>
        </div>

        {/* Ship Status Warning */}
        {isShipDestroyed && (
          <div className="card-game bg-red-500/10 border-red-500/30">
            <div className="flex items-center gap-4">
              <Shield className="w-8 h-8 text-red-500" />
              <div>
                <h3 className="font-semibold text-red-400">
                  {language === 'tr' ? 'Gemi Hasar Görmüş!' : 'Ship Damaged!'}
                </h3>
                <p className="text-sm text-red-300">
                  {language === 'tr' 
                    ? 'Savaşmadan önce geminizi tamir etmelisiniz.' 
                    : 'You must repair your ship before battling.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Ship Status */}
        <div className="card-game">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-cinzel text-xl font-semibold text-white">
              {language === 'tr' ? 'Gemi Durumu' : 'Ship Status'}
            </h2>
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-slate-400" />
              <span className="text-white font-bold">{player.ship.hull} / {player.ship.max_hull}</span>
            </div>
          </div>
          <div className="h-4 bg-slate-800 rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all duration-500 ${
                hullProgress > 50 ? 'bg-emerald-500' : hullProgress > 25 ? 'bg-amber-500' : 'bg-red-500'
              }`}
              style={{ width: `${hullProgress}%` }}
            />
          </div>
          
          <div className="grid grid-cols-3 gap-4 mt-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-white">{player.ship.cannons}</p>
              <p className="text-xs text-slate-500 uppercase">{t('cannons')}</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-white">{player.ship.cannon_damage}</p>
              <p className="text-xs text-slate-500 uppercase">{language === 'tr' ? 'Hasar' : 'Damage'}</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-white">
                {player.crew.filter(c => c.role === 'topcu').reduce((acc, c) => acc + c.skill, 0) * 5}
              </p>
              <p className="text-xs text-slate-500 uppercase">{language === 'tr' ? 'Topçu Bonusu' : 'Gunner Bonus'}</p>
            </div>
          </div>
        </div>

        {/* Battle Mode Tabs */}
        <div className="flex gap-4">
          <Button
            onClick={() => setBattleMode('npc')}
            className={battleMode === 'npc' ? 'btn-pirate' : 'btn-secondary'}
            data-testid="npc-battle-tab"
          >
            <Skull className="w-5 h-5 mr-2" />
            {t('attackNPC')}
          </Button>
          <Button
            onClick={() => setBattleMode('pvp')}
            className={battleMode === 'pvp' ? 'btn-pirate' : 'btn-secondary'}
            data-testid="pvp-battle-tab"
          >
            <Users className="w-5 h-5 mr-2" />
            {t('attackPlayer')}
          </Button>
        </div>

        {/* NPC Battle */}
        {battleMode === 'npc' && (
          <div className="card-game text-center py-12" data-testid="npc-battle-section">
            <Skull className="w-20 h-20 text-red-500 mx-auto mb-6" />
            <h2 className="font-cinzel text-2xl font-bold text-white mb-4">
              {language === 'tr' ? 'NPC Gemisine Saldır' : 'Attack NPC Ship'}
            </h2>
            <p className="text-slate-400 mb-8 max-w-md mx-auto">
              {language === 'tr' 
                ? 'Rastgele bir düşman gemisine saldır ve ganimet topla. Dikkatli ol, kaybedebilirsin!' 
                : 'Attack a random enemy ship and collect loot. Be careful, you might lose!'}
            </p>
            <Button
              onClick={handleNPCBattle}
              disabled={battling || isShipDestroyed}
              className="btn-pirate text-xl px-12 py-6"
              data-testid="attack-npc-btn"
            >
              {battling ? (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  {language === 'tr' ? 'Savaşılıyor...' : 'Fighting...'}
                </div>
              ) : (
                <>
                  <Sword className="w-6 h-6 mr-3" />
                  {t('attackNPC')}
                </>
              )}
            </Button>
          </div>
        )}

        {/* PvP Battle */}
        {battleMode === 'pvp' && (
          <div data-testid="pvp-battle-section">
            <h2 className="font-cinzel text-xl font-semibold text-white mb-4">
              {t('selectTarget')}
            </h2>
            
            {loadingTargets ? (
              <div className="card-game text-center py-8">
                <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
              </div>
            ) : pvpTargets.length === 0 ? (
              <div className="card-game text-center py-12">
                <Users className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">
                  {language === 'tr' 
                    ? 'Şu anda saldırılabilecek oyuncu yok' 
                    : 'No players available to attack right now'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pvpTargets.map((target) => (
                  <div 
                    key={target.player_id} 
                    className="card-game flex items-center justify-between"
                    data-testid={`pvp-target-${target.player_id}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center">
                        <span className="font-cinzel text-xl font-bold text-amber-500">
                          {target.name?.[0]?.toUpperCase() || '?'}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-white">{target.name}</h3>
                        <p className="text-sm text-slate-500">
                          {t('level')} {target.level} • {target.alliance ? t(`alliances.${target.alliance}`) : t('alliances.independent')}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm text-slate-500">{t('reputation')}</p>
                        <p className="font-bold text-purple-500">{target.reputation}</p>
                      </div>
                      <Button
                        onClick={() => handlePvPBattle(target.player_id)}
                        disabled={battling || isShipDestroyed}
                        className="btn-pirate"
                        data-testid={`attack-player-${target.player_id}`}
                      >
                        <Target className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Battle Result */}
        {battleResult && (
          <div className={`card-game ${battleResult.victory ? 'border-emerald-500/50' : 'border-red-500/50'}`} data-testid="battle-result">
            <div className="text-center mb-6">
              {battleResult.victory ? (
                <>
                  <Trophy className="w-16 h-16 text-amber-500 mx-auto mb-4" />
                  <h2 className="font-cinzel text-3xl font-bold text-emerald-500">{t('victory')}</h2>
                </>
              ) : (
                <>
                  <Skull className="w-16 h-16 text-red-500 mx-auto mb-4" />
                  <h2 className="font-cinzel text-3xl font-bold text-red-500">{t('defeat')}</h2>
                </>
              )}
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="stat-panel">
                <span className="text-sm text-slate-500">{language === 'tr' ? 'Turlar' : 'Rounds'}</span>
                <span className="text-xl font-bold text-white">{battleResult.rounds}</span>
              </div>
              <div className="stat-panel">
                <span className="text-sm text-slate-500">{t('damageTaken')}</span>
                <span className="text-xl font-bold text-red-500">{battleResult.player_damage_taken || battleResult.your_damage}</span>
              </div>
              {battleResult.type === 'pvp' && (
                <div className="stat-panel">
                  <span className="text-sm text-slate-500">{t('damageDealt')}</span>
                  <span className="text-xl font-bold text-emerald-500">{battleResult.enemy_damage}</span>
                </div>
              )}
              <div className="stat-panel">
                <span className="text-sm text-slate-500">{language === 'tr' ? 'Gemi Gövdesi' : 'Ship Hull'}</span>
                <span className="text-xl font-bold text-white">{battleResult.ship_hull || battleResult.your_hull}</span>
              </div>
            </div>

            {/* Loot */}
            {battleResult.victory && Object.keys(battleResult.loot || {}).length > 0 && (
              <div className="border-t border-slate-800 pt-6">
                <h3 className="font-semibold text-amber-500 mb-4 flex items-center gap-2">
                  <Coins className="w-5 h-5" />
                  {t('loot')}
                </h3>
                <div className="flex flex-wrap gap-4">
                  {Object.entries(battleResult.loot).map(([item, amount]) => (
                    <div key={item} className="flex items-center gap-2 bg-slate-800 px-4 py-2 rounded-lg">
                      <span className="text-slate-400">{item === 'gold' ? t('gold') : t(`items.${item}`)}</span>
                      <span className="font-bold text-amber-500">+{amount}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Level Up */}
            {battleResult.level_up && (
              <div className="mt-6 p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg text-center">
                <Zap className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                <p className="text-amber-500 font-bold">
                  {language === 'tr' ? `Seviye atladın! Yeni seviye: ${battleResult.new_level}` : `Level up! New level: ${battleResult.new_level}`}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </GameLayout>
  );
};

export default BattlePage;
