import { useEffect, useState } from 'react';
import { useGame } from '../contexts/GameContext';
import { useTranslation } from '../i18n/translations';
import GameLayout from '../components/layout/GameLayout';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { 
  Trophy, 
  Medal,
  Star,
  Sword,
  Coins,
  Crown
} from 'lucide-react';

const LeaderboardPage = () => {
  const { leaderboard, fetchLeaderboard, player, language } = useGame();
  const { t } = useTranslation(language);
  const [sortBy, setSortBy] = useState('reputation');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadLeaderboard = async () => {
      setLoading(true);
      await fetchLeaderboard(sortBy);
      setLoading(false);
    };
    loadLeaderboard();
  }, [sortBy, fetchLeaderboard]);

  const sortOptions = [
    { value: 'reputation', label: t('reputation'), icon: Star },
    { value: 'level', label: t('level'), icon: Crown },
    { value: 'battles_won', label: t('battlesWon'), icon: Sword },
    { value: 'total_loot', label: t('totalLoot'), icon: Coins },
  ];

  const getRankIcon = (rank) => {
    if (rank === 1) return <Trophy className="w-6 h-6 text-amber-500" />;
    if (rank === 2) return <Medal className="w-6 h-6 text-slate-300" />;
    if (rank === 3) return <Medal className="w-6 h-6 text-amber-700" />;
    return <span className="w-6 h-6 flex items-center justify-center text-slate-500 font-bold">{rank}</span>;
  };

  const getAllianceColor = (alliance) => {
    switch (alliance) {
      case 'ottoman': return 'text-red-500 bg-red-500/10';
      case 'spanish': return 'text-yellow-500 bg-yellow-500/10';
      case 'venetian': return 'text-blue-500 bg-blue-500/10';
      default: return 'text-slate-400 bg-slate-500/10';
    }
  };

  return (
    <GameLayout>
      <div className="space-y-8" data-testid="leaderboard-page">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-amber-500/10 flex items-center justify-center">
              <Trophy className="w-10 h-10 text-amber-500" />
            </div>
            <div>
              <h1 className="font-cinzel text-3xl font-bold text-white">{t('leaderboard')}</h1>
              <p className="text-slate-400">
                {language === 'tr' ? 'En iyi korsanlar' : 'Top pirates'}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-400">{t('sortBy')}:</span>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-48 bg-slate-900 border-slate-800" data-testid="sort-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 border-slate-800">
                {sortOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    <div className="flex items-center gap-2">
                      <option.icon className="w-4 h-4" />
                      {option.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Leaderboard Table */}
        {loading ? (
          <div className="card-game text-center py-16">
            <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="card-game text-center py-16">
            <Trophy className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400">
              {language === 'tr' ? 'Henüz sıralama yok' : 'No rankings yet'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Top 3 Podium */}
            {leaderboard.length >= 3 && (
              <div className="grid grid-cols-3 gap-4 mb-8">
                {/* 2nd Place */}
                <div className="card-game text-center pt-8 order-1" data-testid="rank-2">
                  <Medal className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <div className="w-16 h-16 rounded-full bg-slate-800 mx-auto mb-3 flex items-center justify-center">
                    <span className="font-cinzel text-2xl font-bold text-slate-300">
                      {leaderboard[1]?.name?.[0]?.toUpperCase() || '?'}
                    </span>
                  </div>
                  <h3 className="font-semibold text-white">{leaderboard[1]?.name}</h3>
                  <p className="text-sm text-slate-500">{t('level')} {leaderboard[1]?.level}</p>
                  <p className="text-2xl font-bold text-slate-300 mt-2">
                    {leaderboard[1]?.[sortBy]}
                  </p>
                </div>
                
                {/* 1st Place */}
                <div className="card-game text-center border-amber-500/50 order-2 transform scale-105" data-testid="rank-1">
                  <Trophy className="w-16 h-16 text-amber-500 mx-auto mb-3 animate-float" />
                  <div className="w-20 h-20 rounded-full bg-amber-500/20 mx-auto mb-3 flex items-center justify-center border-2 border-amber-500">
                    <span className="font-cinzel text-3xl font-bold text-amber-500">
                      {leaderboard[0]?.name?.[0]?.toUpperCase() || '?'}
                    </span>
                  </div>
                  <h3 className="font-semibold text-white text-lg">{leaderboard[0]?.name}</h3>
                  <p className="text-sm text-slate-500">{t('level')} {leaderboard[0]?.level}</p>
                  <p className="text-3xl font-bold text-amber-500 mt-2">
                    {leaderboard[0]?.[sortBy]}
                  </p>
                </div>
                
                {/* 3rd Place */}
                <div className="card-game text-center pt-12 order-3" data-testid="rank-3">
                  <Medal className="w-10 h-10 text-amber-700 mx-auto mb-3" />
                  <div className="w-14 h-14 rounded-full bg-slate-800 mx-auto mb-3 flex items-center justify-center">
                    <span className="font-cinzel text-xl font-bold text-amber-700">
                      {leaderboard[2]?.name?.[0]?.toUpperCase() || '?'}
                    </span>
                  </div>
                  <h3 className="font-semibold text-white">{leaderboard[2]?.name}</h3>
                  <p className="text-sm text-slate-500">{t('level')} {leaderboard[2]?.level}</p>
                  <p className="text-xl font-bold text-amber-700 mt-2">
                    {leaderboard[2]?.[sortBy]}
                  </p>
                </div>
              </div>
            )}

            {/* Full List */}
            <div className="card-game overflow-hidden p-0">
              <table className="w-full">
                <thead className="bg-slate-900">
                  <tr>
                    <th className="text-left px-6 py-4 text-xs text-slate-500 uppercase tracking-wider">{t('rank')}</th>
                    <th className="text-left px-6 py-4 text-xs text-slate-500 uppercase tracking-wider">{t('player')}</th>
                    <th className="text-center px-6 py-4 text-xs text-slate-500 uppercase tracking-wider">{t('alliance')}</th>
                    <th className="text-center px-6 py-4 text-xs text-slate-500 uppercase tracking-wider">{t('level')}</th>
                    <th className="text-right px-6 py-4 text-xs text-slate-500 uppercase tracking-wider">
                      {sortOptions.find(s => s.value === sortBy)?.label}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {leaderboard.map((entry, index) => {
                    const isCurrentPlayer = entry.player_id === player?.player_id;
                    return (
                      <tr 
                        key={entry.player_id}
                        className={`${isCurrentPlayer ? 'bg-amber-500/5' : 'hover:bg-slate-900/50'} transition-colors`}
                        data-testid={`leaderboard-row-${index + 1}`}
                      >
                        <td className="px-6 py-4">
                          {getRankIcon(index + 1)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full ${isCurrentPlayer ? 'bg-amber-500/20' : 'bg-slate-800'} flex items-center justify-center`}>
                              <span className={`font-cinzel font-bold ${isCurrentPlayer ? 'text-amber-500' : 'text-slate-400'}`}>
                                {entry.name?.[0]?.toUpperCase() || '?'}
                              </span>
                            </div>
                            <div>
                              <span className={`font-medium ${isCurrentPlayer ? 'text-amber-500' : 'text-white'}`}>
                                {entry.name}
                                {isCurrentPlayer && <span className="ml-2 text-xs text-slate-500">({language === 'tr' ? 'Sen' : 'You'})</span>}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          {entry.alliance ? (
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${getAllianceColor(entry.alliance)}`}>
                              {t(`alliances.${entry.alliance}`)}
                            </span>
                          ) : (
                            <span className="text-slate-500">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="text-white font-medium">{entry.level}</span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className="text-amber-500 font-bold text-lg">{entry[sortBy]}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </GameLayout>
  );
};

export default LeaderboardPage;
