import { useState, useEffect, useRef, useCallback } from 'react';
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
  Users,
  Crosshair,
  Wind,
  Anchor,
  RefreshCw
} from 'lucide-react';

const BattlePage = () => {
  const { player, battleNPC, battlePvP, fetchPvPTargets, fetchEnemies, enemies, language } = useGame();
  const { t } = useTranslation(language);
  const [battling, setBattling] = useState(false);
  const [battleResult, setBattleResult] = useState(null);
  const [pvpTargets, setPvpTargets] = useState([]);
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [battleMode, setBattleMode] = useState('npc');
  const [selectedEnemy, setSelectedEnemy] = useState(null);
  const [showBattle3D, setShowBattle3D] = useState(false);
  const [battlePhase, setBattlePhase] = useState('idle'); // idle, preparing, fighting, result
  const canvasRef = useRef(null);
  const animationRef = useRef(null);

  useEffect(() => {
    if (battleMode === 'pvp') {
      loadPvPTargets();
    } else {
      loadEnemies();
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

  const loadEnemies = async () => {
    setLoadingTargets(true);
    try {
      await fetchEnemies();
    } catch (error) {
      console.error('Failed to load enemies:', error);
    } finally {
      setLoadingTargets(false);
    }
  };

  // Simple 2D battle animation
  const startBattleAnimation = useCallback((result) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    let playerX = 100;
    let enemyX = width - 150;
    let playerHealth = player.ship.hull;
    let enemyHealth = result.enemy?.max_hull || 100;
    let frame = 0;
    let currentRound = 0;
    const battleLog = result.battle_log || [];

    const animate = () => {
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(0, 0, width, height);

      // Draw waves
      ctx.beginPath();
      ctx.strokeStyle = '#1e40af';
      ctx.lineWidth = 2;
      for (let i = 0; i < width; i += 20) {
        ctx.moveTo(i, height - 50 + Math.sin((i + frame) * 0.05) * 10);
        ctx.lineTo(i + 10, height - 50 + Math.sin((i + 10 + frame) * 0.05) * 10);
      }
      ctx.stroke();

      // Draw player ship
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(playerX, height - 100);
      ctx.lineTo(playerX + 80, height - 80);
      ctx.lineTo(playerX + 80, height - 60);
      ctx.lineTo(playerX, height - 60);
      ctx.closePath();
      ctx.fill();

      // Ship mast
      ctx.fillStyle = '#92400e';
      ctx.fillRect(playerX + 30, height - 150, 8, 90);
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.moveTo(playerX + 34, height - 150);
      ctx.lineTo(playerX + 70, height - 120);
      ctx.lineTo(playerX + 34, height - 90);
      ctx.closePath();
      ctx.fill();

      // Draw enemy ship
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(enemyX + 80, height - 100);
      ctx.lineTo(enemyX, height - 80);
      ctx.lineTo(enemyX, height - 60);
      ctx.lineTo(enemyX + 80, height - 60);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(enemyX + 35, height - 150, 8, 90);
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.moveTo(enemyX + 39, height - 150);
      ctx.lineTo(enemyX + 5, height - 120);
      ctx.lineTo(enemyX + 39, height - 90);
      ctx.closePath();
      ctx.fill();

      // Health bars
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(20, 20, 200, 20);
      ctx.fillRect(width - 220, 20, 200, 20);

      const playerHealthPercent = Math.max(0, playerHealth / player.ship.max_hull);
      const enemyHealthPercent = Math.max(0, enemyHealth / (result.enemy?.max_hull || 100));

      ctx.fillStyle = playerHealthPercent > 0.5 ? '#22c55e' : playerHealthPercent > 0.25 ? '#eab308' : '#ef4444';
      ctx.fillRect(20, 20, 200 * playerHealthPercent, 20);

      ctx.fillStyle = enemyHealthPercent > 0.5 ? '#22c55e' : enemyHealthPercent > 0.25 ? '#eab308' : '#ef4444';
      ctx.fillRect(width - 220, 20, 200 * enemyHealthPercent, 20);

      // Labels
      ctx.fillStyle = '#ffffff';
      ctx.font = '14px Montserrat';
      ctx.fillText(player.name, 20, 55);
      ctx.fillText(result.enemy?.name || 'Enemy', width - 220, 55);

      // Cannon fire animation
      if (frame % 60 < 30 && currentRound < battleLog.length) {
        const log = battleLog[Math.floor(currentRound)];
        if (log) {
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          if (log.attacker === 'player') {
            ctx.arc(playerX + 80 + (frame % 30) * 10, height - 80, 5, 0, Math.PI * 2);
          } else {
            ctx.arc(enemyX - (frame % 30) * 10, height - 80, 5, 0, Math.PI * 2);
          }
          ctx.fill();
        }
      }

      // Update health based on battle log
      if (frame % 60 === 0 && currentRound < battleLog.length) {
        const log = battleLog[currentRound];
        if (log) {
          if (log.attacker === 'player') {
            enemyHealth = log.target_hull;
          } else {
            playerHealth = log.target_hull;
          }
        }
        currentRound++;
      }

      frame++;

      if (currentRound <= battleLog.length && (playerHealth > 0 && enemyHealth > 0)) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        // Show result
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, width, height);

        ctx.fillStyle = result.victory ? '#22c55e' : '#ef4444';
        ctx.font = 'bold 48px Cinzel';
        ctx.textAlign = 'center';
        ctx.fillText(result.victory ? (language === 'tr' ? 'ZAFER!' : 'VICTORY!') : (language === 'tr' ? 'YENİLGİ!' : 'DEFEAT!'), width / 2, height / 2);

        setBattlePhase('result');
      }
    };

    animate();
  }, [player, language]);

  const handleNPCBattle = async (enemy = null) => {
    setBattling(true);
    setBattleResult(null);
    setShowBattle3D(true);
    setBattlePhase('fighting');

    try {
      const result = await battleNPC();
      setBattleResult({ ...result, type: 'npc' });

      // Start animation
      setTimeout(() => {
        startBattleAnimation(result);
      }, 500);

      if (result.victory) {
        setTimeout(() => {
          toast.success(language === 'tr' ? 'Zafer! Ganimet toplandı!' : 'Victory! Loot collected!');
        }, 3000);
      } else {
        setTimeout(() => {
          toast.error(language === 'tr' ? 'Yenildin!' : 'You were defeated!');
        }, 3000);
      }
    } catch (error) {
      toast.error(error);
      setShowBattle3D(false);
      setBattlePhase('idle');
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

      loadPvPTargets();
    } catch (error) {
      toast.error(error);
    } finally {
      setBattling(false);
    }
  };

  const closeBattle3D = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    setShowBattle3D(false);
    setBattlePhase('idle');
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

  const hullProgress = (player.ship.hull / player.ship.max_hull) * 100;
  const isShipDestroyed = player.ship.hull <= 0;

  return (
    <GameLayout>
      <div className="space-y-8" data-testid="battle-page">
        {/* 3D Battle Modal */}
        {showBattle3D && (
          <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
            <div className="w-full max-w-4xl">
              <canvas
                ref={canvasRef}
                width={800}
                height={400}
                className="w-full rounded-xl border-2 border-amber-500/30"
              />
              
              {battlePhase === 'result' && battleResult && (
                <div className="mt-6 card-game">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-cinzel text-xl font-bold text-white">{t('battleResult')}</h3>
                    <Button onClick={closeBattle3D} className="btn-secondary">
                      {t('close')}
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="stat-panel">
                      <span className="text-sm text-slate-500">{language === 'tr' ? 'Turlar' : 'Rounds'}</span>
                      <span className="text-xl font-bold text-white">{battleResult.rounds}</span>
                    </div>
                    <div className="stat-panel">
                      <span className="text-sm text-slate-500">{t('damageTaken')}</span>
                      <span className="text-xl font-bold text-red-500">{battleResult.player_damage_taken}</span>
                    </div>
                    <div className="stat-panel">
                      <span className="text-sm text-slate-500">{t('damageDealt')}</span>
                      <span className="text-xl font-bold text-emerald-500">{battleResult.enemy_damage_taken}</span>
                    </div>
                    <div className="stat-panel">
                      <span className="text-sm text-slate-500">{language === 'tr' ? 'XP' : 'XP'}</span>
                      <span className="text-xl font-bold text-purple-500">+{battleResult.experience}</span>
                    </div>
                  </div>
                  
                  {battleResult.victory && Object.keys(battleResult.loot || {}).length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-800">
                      <h4 className="text-amber-500 font-semibold mb-2 flex items-center gap-2">
                        <Coins className="w-4 h-4" />
                        {t('loot')}
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(battleResult.loot).map(([item, amount]) => (
                          <span key={item} className="px-3 py-1 bg-slate-800 rounded-lg text-sm">
                            <span className="text-slate-400">{item === 'gold' ? t('gold') : item === 'diamonds' ? t('diamonds') : t(`items.${item}`)}</span>
                            <span className="text-amber-500 ml-2">+{amount}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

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

        {/* NPC Battle - Enemy Selection */}
        {battleMode === 'npc' && (
          <div data-testid="npc-battle-section">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-cinzel text-xl font-semibold text-white">
                {t('findEnemies')}
              </h2>
              <Button onClick={loadEnemies} className="btn-secondary" disabled={loadingTargets}>
                <RefreshCw className={`w-4 h-4 mr-2 ${loadingTargets ? 'animate-spin' : ''}`} />
                {language === 'tr' ? 'Yenile' : 'Refresh'}
              </Button>
            </div>

            {loadingTargets ? (
              <div className="card-game text-center py-8">
                <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
              </div>
            ) : enemies.length === 0 ? (
              <div className="card-game text-center py-12">
                <Skull className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">
                  {language === 'tr' ? 'Düşman bulunamadı' : 'No enemies found'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {enemies.map((enemy) => (
                  <div 
                    key={enemy.enemy_id}
                    className={`card-game cursor-pointer transition-all ${
                      enemy.is_boss ? 'border-red-500/50 bg-red-500/5' : ''
                    } ${selectedEnemy?.enemy_id === enemy.enemy_id ? 'border-amber-500' : ''}`}
                    onClick={() => setSelectedEnemy(enemy)}
                    data-testid={`enemy-${enemy.enemy_id}`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          enemy.is_boss ? 'bg-red-500/20' : 'bg-slate-800'
                        }`}>
                          {enemy.is_boss ? (
                            <Skull className="w-6 h-6 text-red-500" />
                          ) : (
                            <Target className="w-6 h-6 text-slate-400" />
                          )}
                        </div>
                        <div>
                          <h3 className="font-semibold text-white">{enemy.name}</h3>
                          <p className="text-xs text-slate-500">Lv. {enemy.level}</p>
                        </div>
                      </div>
                      {enemy.is_boss && (
                        <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded-full">BOSS</span>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-3 gap-2 text-center text-sm">
                      <div>
                        <p className="text-slate-500">{t('hull')}</p>
                        <p className="text-white font-medium">{enemy.hull}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">{t('cannons')}</p>
                        <p className="text-white font-medium">{enemy.cannons}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">{language === 'tr' ? 'Ödül' : 'Reward'}</p>
                        <p className="text-amber-500 font-medium">x{enemy.loot_multiplier}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Attack Button */}
            <div className="mt-6 text-center">
              <Button
                onClick={() => handleNPCBattle(selectedEnemy)}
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
                    <Crosshair className="w-6 h-6 mr-3" />
                    {t('startBattle')}
                  </>
                )}
              </Button>
            </div>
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

        {/* Battle Result (non-3D) */}
        {battleResult && !showBattle3D && (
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
            
            {battleResult.victory && battleResult.loot && Object.keys(battleResult.loot).length > 0 && (
              <div className="border-t border-slate-800 pt-6">
                <h3 className="font-semibold text-amber-500 mb-4 flex items-center gap-2">
                  <Coins className="w-5 h-5" />
                  {t('loot')}
                </h3>
                <div className="flex flex-wrap gap-4">
                  {Object.entries(battleResult.loot).map(([item, amount]) => (
                    <div key={item} className="flex items-center gap-2 bg-slate-800 px-4 py-2 rounded-lg">
                      <span className="text-slate-400">{item === 'gold' ? t('gold') : item === 'diamonds' ? t('diamonds') : t(`items.${item}`)}</span>
                      <span className="font-bold text-amber-500">+{amount}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </GameLayout>
  );
};

export default BattlePage;
