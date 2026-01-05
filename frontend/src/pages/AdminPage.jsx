import { useState, useEffect } from 'react';
import { useGame } from '../contexts/GameContext';
import { useTranslation } from '../i18n/translations';
import GameLayout from '../components/layout/GameLayout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { toast } from 'sonner';
import { 
  Shield, 
  Users, 
  Sword, 
  Coins, 
  Diamond,
  Ship,
  Search,
  Gift,
  Ban,
  UserCheck,
  TrendingUp,
  RefreshCw
} from 'lucide-react';

const AdminPage = () => {
  const { user, language, shipTypes, getAdminStats, getAllPlayers, adminGift, adminBan, adminUnban } = useGame();
  const { t } = useTranslation(language);
  const [stats, setStats] = useState(null);
  const [players, setPlayers] = useState([]);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [giftForm, setGiftForm] = useState({ gold: 0, diamonds: 0, shipType: 'none' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, playersData] = await Promise.all([
        getAdminStats(),
        getAllPlayers()
      ]);
      setStats(statsData);
      setPlayers(playersData.players);
      setTotalPlayers(playersData.total);
    } catch (error) {
      toast.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleGift = async () => {
    if (!selectedPlayer) {
      toast.error(language === 'tr' ? 'Lütfen bir oyuncu seçin' : 'Please select a player');
      return;
    }

    try {
      await adminGift(
        selectedPlayer.player_id,
        giftForm.gold,
        giftForm.diamonds,
        giftForm.shipType !== 'none' ? giftForm.shipType : null
      );
      toast.success(language === 'tr' ? 'Hediye gönderildi!' : 'Gift sent!');
      setGiftForm({ gold: 0, diamonds: 0, shipType: 'none' });
      loadData();
    } catch (error) {
      toast.error(error);
    }
  };

  const handleBan = async (player) => {
    const reason = prompt(language === 'tr' ? 'Ban sebebi:' : 'Ban reason:');
    if (!reason) return;

    try {
      await adminBan(player.player_id, reason);
      toast.success(language === 'tr' ? 'Oyuncu banlandı' : 'Player banned');
      loadData();
    } catch (error) {
      toast.error(error);
    }
  };

  const handleUnban = async (player) => {
    try {
      await adminUnban(player.player_id);
      toast.success(language === 'tr' ? 'Ban kaldırıldı' : 'Player unbanned');
      loadData();
    } catch (error) {
      toast.error(error);
    }
  };

  const filteredPlayers = players.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.player_id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!user?.is_admin && user?.email !== 'kordugumm42@gmail.com') {
    return (
      <GameLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Shield className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">
              {language === 'tr' ? 'Erişim Engellendi' : 'Access Denied'}
            </h2>
            <p className="text-slate-400">
              {language === 'tr' ? 'Bu sayfaya erişim yetkiniz yok.' : 'You do not have permission to access this page.'}
            </p>
          </div>
        </div>
      </GameLayout>
    );
  }

  if (loading) {
    return (
      <GameLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </GameLayout>
    );
  }

  return (
    <GameLayout>
      <div className="space-y-8" data-testid="admin-page">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-red-500/10 flex items-center justify-center">
              <Shield className="w-10 h-10 text-red-500" />
            </div>
            <div>
              <h1 className="font-cinzel text-3xl font-bold text-white">{t('adminPanel')}</h1>
              <p className="text-slate-400">{user?.email}</p>
            </div>
          </div>
          
          <Button onClick={loadData} className="btn-secondary" data-testid="refresh-btn">
            <RefreshCw className="w-4 h-4 mr-2" />
            {language === 'tr' ? 'Yenile' : 'Refresh'}
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card-game" data-testid="stat-users">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">{t('totalUsers')}</p>
                <p className="text-3xl font-bold text-white">{stats?.total_users || 0}</p>
              </div>
              <Users className="w-10 h-10 text-blue-500" />
            </div>
          </div>
          
          <div className="card-game" data-testid="stat-players">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">{t('totalPlayers')}</p>
                <p className="text-3xl font-bold text-white">{stats?.total_players || 0}</p>
              </div>
              <Ship className="w-10 h-10 text-amber-500" />
            </div>
          </div>
          
          <div className="card-game" data-testid="stat-battles">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">{t('totalBattles')}</p>
                <p className="text-3xl font-bold text-white">{stats?.total_battles || 0}</p>
              </div>
              <Sword className="w-10 h-10 text-red-500" />
            </div>
          </div>
        </div>

        {/* Gift Panel */}
        <div className="card-game">
          <h2 className="font-cinzel text-xl font-semibold text-white mb-6 flex items-center gap-2">
            <Gift className="w-6 h-6 text-amber-500" />
            {t('giveGift')}
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div>
              <label className="text-sm text-slate-400 mb-2 block">{language === 'tr' ? 'Oyuncu Seç' : 'Select Player'}</label>
              <Select 
                value={selectedPlayer?.player_id || ''} 
                onValueChange={(val) => setSelectedPlayer(players.find(p => p.player_id === val))}
              >
                <SelectTrigger className="bg-slate-950 border-slate-800" data-testid="select-player">
                  <SelectValue placeholder={language === 'tr' ? 'Oyuncu seç...' : 'Select player...'} />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800 max-h-60">
                  {filteredPlayers.map((p) => (
                    <SelectItem key={p.player_id} value={p.player_id}>
                      {p.name} (Lv.{p.level})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="text-sm text-slate-400 mb-2 block">{t('gold')}</label>
              <div className="relative">
                <Coins className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-500" />
                <Input
                  type="number"
                  value={giftForm.gold}
                  onChange={(e) => setGiftForm({ ...giftForm, gold: parseInt(e.target.value) || 0 })}
                  className="pl-10 bg-slate-950 border-slate-800"
                  data-testid="gift-gold"
                />
              </div>
            </div>
            
            <div>
              <label className="text-sm text-slate-400 mb-2 block">{t('diamonds')}</label>
              <div className="relative">
                <Diamond className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cyan-500" />
                <Input
                  type="number"
                  value={giftForm.diamonds}
                  onChange={(e) => setGiftForm({ ...giftForm, diamonds: parseInt(e.target.value) || 0 })}
                  className="pl-10 bg-slate-950 border-slate-800"
                  data-testid="gift-diamonds"
                />
              </div>
            </div>
            
            <div>
              <label className="text-sm text-slate-400 mb-2 block">{language === 'tr' ? 'Özel Gemi' : 'Special Ship'}</label>
              <Select 
                value={giftForm.shipType} 
                onValueChange={(val) => setGiftForm({ ...giftForm, shipType: val })}
              >
                <SelectTrigger className="bg-slate-950 border-slate-800" data-testid="gift-ship">
                  <SelectValue placeholder={language === 'tr' ? 'Gemi seç...' : 'Select ship...'} />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800">
                  <SelectItem value="none">-</SelectItem>
                  {Object.entries(shipTypes).map(([key, ship]) => (
                    <SelectItem key={key} value={key}>
                      {language === 'tr' ? ship.name_tr : ship.name_en}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <Button onClick={handleGift} className="btn-pirate" data-testid="send-gift-btn">
            <Gift className="w-4 h-4 mr-2" />
            {t('giveGift')}
          </Button>
        </div>

        {/* Players List */}
        <div className="card-game">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-cinzel text-xl font-semibold text-white flex items-center gap-2">
              <Users className="w-6 h-6 text-blue-500" />
              {language === 'tr' ? 'Oyuncular' : 'Players'} ({totalPlayers})
            </h2>
            
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <Input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('playerSearch')}
                className="pl-10 bg-slate-950 border-slate-800 w-64"
                data-testid="search-player"
              />
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-800">
                <tr>
                  <th className="text-left px-4 py-3 text-xs text-slate-500 uppercase">{language === 'tr' ? 'Oyuncu' : 'Player'}</th>
                  <th className="text-center px-4 py-3 text-xs text-slate-500 uppercase">{t('level')}</th>
                  <th className="text-center px-4 py-3 text-xs text-slate-500 uppercase">{t('gold')}</th>
                  <th className="text-center px-4 py-3 text-xs text-slate-500 uppercase">{t('diamonds')}</th>
                  <th className="text-center px-4 py-3 text-xs text-slate-500 uppercase">{t('reputation')}</th>
                  <th className="text-center px-4 py-3 text-xs text-slate-500 uppercase">{language === 'tr' ? 'Gemi' : 'Ship'}</th>
                  <th className="text-right px-4 py-3 text-xs text-slate-500 uppercase">{language === 'tr' ? 'İşlemler' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredPlayers.map((player) => (
                  <tr key={player.player_id} className="hover:bg-slate-900/50" data-testid={`player-row-${player.player_id}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center">
                          <span className="font-bold text-amber-500">{player.name?.[0]?.toUpperCase()}</span>
                        </div>
                        <div>
                          <p className="font-medium text-white">{player.name}</p>
                          <p className="text-xs text-slate-500">{player.player_id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-white font-medium">{player.level}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-amber-500 font-medium">{player.gold}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-cyan-500 font-medium">{player.diamonds}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-purple-500 font-medium">{player.reputation}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-slate-400 text-sm">{player.ship?.name}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelectedPlayer(player)}
                          className="text-amber-500 hover:text-amber-400 hover:bg-amber-500/10"
                          data-testid={`select-${player.player_id}`}
                        >
                          <Gift className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleBan(player)}
                          className="text-red-500 hover:text-red-400 hover:bg-red-500/10"
                          data-testid={`ban-${player.player_id}`}
                        >
                          <Ban className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Players */}
        <div className="card-game">
          <h2 className="font-cinzel text-xl font-semibold text-white mb-6 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-emerald-500" />
            {language === 'tr' ? 'En İyi Oyuncular' : 'Top Players'}
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {stats?.top_players?.map((player, index) => (
              <div key={player.player_id} className="p-4 bg-slate-950 rounded-lg border border-slate-800">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-lg font-bold ${index === 0 ? 'text-amber-500' : index === 1 ? 'text-slate-300' : index === 2 ? 'text-amber-700' : 'text-slate-500'}`}>
                    #{index + 1}
                  </span>
                  <span className="text-white font-medium">{player.name}</span>
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">{t('level')}</span>
                    <span className="text-white">{player.level}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">{t('reputation')}</span>
                    <span className="text-purple-500">{player.reputation}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </GameLayout>
  );
};

export default AdminPage;
