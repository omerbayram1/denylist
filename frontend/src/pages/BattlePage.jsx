import { useState, useEffect, useRef, useCallback } from 'react';
import { useGame } from '../contexts/GameContext';
import { useTranslation } from '../i18n/translations';
import { useSoundEffects } from '../hooks/useSoundEffects';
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
  RefreshCw,
  Volume2,
  VolumeX,
  Bot,
  Diamond
} from 'lucide-react';

const BattlePage = () => {
  const { player, battleNPC, battlePvP, fetchPvPTargets, fetchEnemies, enemies, language } = useGame();
  const { t } = useTranslation(language);
  const { playSound, playSounds, setMuted, playBattleSequence } = useSoundEffects();
  
  const [battling, setBattling] = useState(false);
  const [battleResult, setBattleResult] = useState(null);
  const [pvpTargets, setPvpTargets] = useState([]);
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [battleMode, setBattleMode] = useState('npc');
  const [selectedEnemy, setSelectedEnemy] = useState(null);
  const [showBattle3D, setShowBattle3D] = useState(false);
  const [battlePhase, setBattlePhase] = useState('idle');
  const [soundEnabled, setSoundEnabled] = useState(true);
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

  const toggleSound = () => {
    const newState = !soundEnabled;
    setSoundEnabled(newState);
    setMuted(!newState);
    playSound('click');
  };

  // Enhanced battle animation with sounds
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
    let cannonBalls = [];
    let explosions = [];

    const animate = () => {
      // Ocean background
      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, '#0c4a6e');
      gradient.addColorStop(1, '#082f49');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Animated waves
      ctx.beginPath();
      ctx.strokeStyle = '#1e40af';
      ctx.lineWidth = 3;
      for (let i = 0; i < width; i += 15) {
        const waveY = height - 60 + Math.sin((i + frame * 2) * 0.04) * 15;
        if (i === 0) {
          ctx.moveTo(i, waveY);
        } else {
          ctx.lineTo(i, waveY);
        }
      }
      ctx.stroke();

      // Draw player ship (detailed)
      drawShip(ctx, playerX, height - 100, '#f59e0b', '#92400e', true);

      // Draw enemy ship
      drawShip(ctx, enemyX, height - 100, '#dc2626', '#7f1d1d', false);

      // Draw cannon balls
      cannonBalls = cannonBalls.filter(ball => {
        ball.x += ball.dx;
        ball.y += ball.dy;
        ball.dy += 0.2; // gravity
        
        ctx.fillStyle = '#1a1a1a';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, 5, 0, Math.PI * 2);
        ctx.fill();
        
        // Check if hit
        if (ball.target === 'enemy' && ball.x > enemyX) {
          explosions.push({ x: ball.x, y: ball.y, size: 0 });
          return false;
        }
        if (ball.target === 'player' && ball.x < playerX + 80) {
          explosions.push({ x: ball.x, y: ball.y, size: 0 });
          return false;
        }
        
        return ball.y < height;
      });

      // Draw explosions
      explosions = explosions.filter(exp => {
        exp.size += 3;
        ctx.fillStyle = `rgba(255, ${150 - exp.size * 2}, 0, ${1 - exp.size / 40})`;
        ctx.beginPath();
        ctx.arc(exp.x, exp.y, exp.size, 0, Math.PI * 2);
        ctx.fill();
        return exp.size < 40;
      });

      // Health bars
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(20, 20, 200, 25);
      ctx.fillRect(width - 220, 20, 200, 25);

      const playerHealthPercent = Math.max(0, playerHealth / player.ship.max_hull);
      const enemyHealthPercent = Math.max(0, enemyHealth / (result.enemy?.max_hull || 100));

      ctx.fillStyle = playerHealthPercent > 0.5 ? '#22c55e' : playerHealthPercent > 0.25 ? '#eab308' : '#ef4444';
      ctx.fillRect(22, 22, 196 * playerHealthPercent, 21);

      ctx.fillStyle = enemyHealthPercent > 0.5 ? '#22c55e' : enemyHealthPercent > 0.25 ? '#eab308' : '#ef4444';
      ctx.fillRect(width - 218, 22, 196 * enemyHealthPercent, 21);

      // Labels
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px Montserrat, sans-serif';
      ctx.fillText(player.name, 20, 62);
      ctx.fillText(result.enemy?.name || 'Enemy', width - 220, 62);

      // Round indicator
      if (currentRound > 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(width/2 - 50, 10, 100, 30);
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 16px Cinzel, serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${t('round')} ${currentRound}`, width/2, 32);
        ctx.textAlign = 'left';
      }

      // Fire cannons at intervals
      if (frame % 60 === 30 && currentRound < battleLog.length) {
        const log = battleLog[currentRound];
        if (log) {
          if (log.attacker === 'player') {
            // Fire from player
            cannonBalls.push({
              x: playerX + 80,
              y: height - 85,
              dx: 15,
              dy: -5,
              target: 'enemy'
            });
            if (soundEnabled) playSound('cannon_fire');
          } else {
            // Fire from enemy
            cannonBalls.push({
              x: enemyX,
              y: height - 85,
              dx: -15,
              dy: -5,
              target: 'player'
            });
            if (soundEnabled) playSound('cannon_hit');
          }
        }
      }

      // Update health based on battle log
      if (frame % 60 === 50 && currentRound < battleLog.length) {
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

      if (currentRound <= battleLog.length && playerHealth > 0 && enemyHealth > 0) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        // Final explosion for loser
        if (enemyHealth <= 0) {
          for (let i = 0; i < 5; i++) {
            explosions.push({ 
              x: enemyX + 40 + Math.random() * 40 - 20, 
              y: height - 80 + Math.random() * 40 - 20, 
              size: 0 
            });
          }
          if (soundEnabled) playSound('explosion');
        }
        
        // Show result after a delay
        setTimeout(() => {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
          ctx.fillRect(0, 0, width, height);

          ctx.fillStyle = result.victory ? '#22c55e' : '#ef4444';
          ctx.font = 'bold 56px Cinzel, serif';
          ctx.textAlign = 'center';
          ctx.fillText(result.victory ? (language === 'tr' ? 'ZAFER!' : 'VICTORY!') : (language === 'tr' ? 'YENİLGİ!' : 'DEFEAT!'), width / 2, height / 2 - 20);
          
          // Show loot
          if (result.victory && result.loot) {
            ctx.fillStyle = '#fbbf24';
            ctx.font = '24px Montserrat, sans-serif';
            const lootText = Object.entries(result.loot).map(([k, v]) => `+${v} ${k}`).join('  ');
            ctx.fillText(lootText, width / 2, height / 2 + 30);
          }
          
          ctx.textAlign = 'left';
          setBattlePhase('result');
          
          if (soundEnabled) {
            playSound(result.victory ? 'victory' : 'defeat');
          }
        }, 1000);
      }
    };

    // Helper function to draw ship
    const drawShip = (ctx, x, y, mainColor, darkColor, facingRight) => {
      // Hull
      ctx.fillStyle = mainColor;
      ctx.beginPath();
      if (facingRight) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + 90, y - 10);
        ctx.lineTo(x + 90, y + 20);
        ctx.lineTo(x, y + 20);
      } else {
        ctx.moveTo(x + 90, y);
        ctx.lineTo(x, y - 10);
        ctx.lineTo(x, y + 20);
        ctx.lineTo(x + 90, y + 20);
      }
      ctx.closePath();
      ctx.fill();

      // Deck
      ctx.fillStyle = darkColor;
      ctx.fillRect(x + 10, y - 5, 70, 10);

      // Mast
      ctx.fillStyle = darkColor;
      ctx.fillRect(x + 40, y - 70, 8, 70);

      // Sail
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      if (facingRight) {
        ctx.moveTo(x + 44, y - 65);
        ctx.lineTo(x + 85, y - 40);
        ctx.lineTo(x + 44, y - 15);
      } else {
        ctx.moveTo(x + 44, y - 65);
        ctx.lineTo(x + 5, y - 40);
        ctx.lineTo(x + 44, y - 15);
      }
      ctx.closePath();
      ctx.fill();

      // Flag
      ctx.fillStyle = facingRight ? '#22c55e' : '#ef4444';
      ctx.beginPath();
      ctx.moveTo(x + 44, y - 70);
      ctx.lineTo(facingRight ? x + 65 : x + 23, y - 65);
      ctx.lineTo(x + 44, y - 60);
      ctx.closePath();
      ctx.fill();
    };

    animate();
  }, [player, language, soundEnabled, playSound, t]);

  const handleNPCBattle = async () => {
    setBattling(true);
    setBattleResult(null);
    setShowBattle3D(true);
    setBattlePhase('fighting');
    
    if (soundEnabled) playSound('pirate_arr');

    try {
      const result = await battleNPC();
      setBattleResult({ ...result, type: 'npc' });

      setTimeout(() => {
        startBattleAnimation(result);
      }, 500);

    } catch (error) {
      toast.error(error);
      setShowBattle3D(false);
      setBattlePhase('idle');
    } finally {
      setBattling(false);
    }
  };

  const handlePvPBattle = async (targetId, targetName, isBot) => {
    setBattling(true);
    setBattleResult(null);
    
    if (soundEnabled) playSound('cannon_fire');

    try {
      const result = await battlePvP(targetId);
      setBattleResult({ ...result, type: 'pvp', is_bot: isBot });

      if (result.victory) {
        toast.success(language === 'tr' ? `${targetName}'ı yendin!` : `You defeated ${targetName}!`);
        if (soundEnabled) playSound('victory');
      } else {
        toast.error(language === 'tr' ? `${targetName} seni yendi!` : `${targetName} defeated you!`);
        if (soundEnabled) playSound('defeat');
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
    setBattleResult(null);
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
                      <span className="text-sm text-slate-500">{t('round')}</span>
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
                      <span className="text-sm text-slate-500">XP</span>
                      <span className="text-xl font-bold text-purple-500">+{battleResult.experience}</span>
                    </div>
                  </div>
                  
                  {battleResult.victory && battleResult.loot && Object.keys(battleResult.loot).length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-800">
                      <h4 className="text-amber-500 font-semibold mb-2 flex items-center gap-2">
                        <Coins className="w-4 h-4" />
                        {t('loot')}
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(battleResult.loot).map(([item, amount]) => (
                          <span key={item} className="px-3 py-1 bg-slate-800 rounded-lg text-sm flex items-center gap-2">
                            {item === 'diamonds' && <Diamond className="w-4 h-4 text-cyan-500" />}
                            <span className="text-slate-400">{item === 'gold' ? t('gold') : item === 'diamonds' ? t('diamonds') : t(`items.${item}`)}</span>
                            <span className="text-amber-500 font-bold">+{amount}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {battleResult.level_up && (
                    <div className="mt-4 p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg text-center">
                      <Zap className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                      <p className="text-amber-500 font-bold">
                        {language === 'tr' ? `Seviye atladın! Yeni seviye: ${battleResult.new_level}` : `Level up! New level: ${battleResult.new_level}`}
                      </p>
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
          
          {/* Sound Toggle */}
          <Button
            onClick={toggleSound}
            className={`${soundEnabled ? 'bg-emerald-600' : 'bg-slate-700'} text-white`}
            data-testid="sound-toggle"
          >
            {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </Button>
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
                  {language === 'tr' ? 'Savaşmadan önce geminizi tamir etmelisiniz.' : 'You must repair your ship before battling.'}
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
          
          <div className="grid grid-cols-4 gap-4 mt-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-white">{player.ship.cannons}</p>
              <p className="text-xs text-slate-500 uppercase">{t('cannons')}</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-white">{player.ship.cannon_damage}</p>
              <p className="text-xs text-slate-500 uppercase">{language === 'tr' ? 'Hasar' : 'Damage'}</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-white">{player.ship.armor || 5}</p>
              <p className="text-xs text-slate-500 uppercase">{language === 'tr' ? 'Zırh' : 'Armor'}</p>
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
                    
                    <div className="grid grid-cols-4 gap-2 text-center text-sm">
                      <div>
                        <p className="text-slate-500">{t('hull')}</p>
                        <p className="text-white font-medium">{enemy.hull}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">{t('cannons')}</p>
                        <p className="text-white font-medium">{enemy.cannons}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">{language === 'tr' ? 'Zırh' : 'Armor'}</p>
                        <p className="text-white font-medium">{enemy.armor}</p>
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

            <div className="mt-6 text-center">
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
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-cinzel text-xl font-semibold text-white">
                {t('selectTarget')}
              </h2>
              <Button onClick={loadPvPTargets} className="btn-secondary" disabled={loadingTargets}>
                <RefreshCw className={`w-4 h-4 mr-2 ${loadingTargets ? 'animate-spin' : ''}`} />
              </Button>
            </div>
            
            {loadingTargets ? (
              <div className="card-game text-center py-8">
                <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
              </div>
            ) : pvpTargets.length === 0 ? (
              <div className="card-game text-center py-12">
                <Users className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">
                  {language === 'tr' ? 'Şu anda saldırılabilecek oyuncu yok' : 'No players available to attack right now'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pvpTargets.map((target) => (
                  <div 
                    key={target.player_id} 
                    className={`card-game flex items-center justify-between ${target.is_bot ? 'border-purple-500/30' : ''}`}
                    data-testid={`pvp-target-${target.player_id}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${target.is_bot ? 'bg-purple-500/20' : 'bg-slate-800'}`}>
                        {target.is_bot ? (
                          <Bot className="w-6 h-6 text-purple-500" />
                        ) : (
                          <span className="font-cinzel text-xl font-bold text-amber-500">
                            {target.name?.[0]?.toUpperCase() || '?'}
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-white">{target.name}</h3>
                          {target.is_bot && (
                            <span className={`text-xs px-2 py-0.5 rounded ${
                              target.bot_difficulty === 'legendary' ? 'bg-amber-500/20 text-amber-400' :
                              target.bot_difficulty === 'hard' ? 'bg-red-500/20 text-red-400' :
                              target.bot_difficulty === 'normal' ? 'bg-blue-500/20 text-blue-400' :
                              'bg-green-500/20 text-green-400'
                            }`}>
                              {target.bot_difficulty?.toUpperCase() || 'BOT'}
                            </span>
                          )}
                        </div>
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
                        onClick={() => handlePvPBattle(target.player_id, target.name, target.is_bot)}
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

        {/* Non-modal Battle Result */}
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
