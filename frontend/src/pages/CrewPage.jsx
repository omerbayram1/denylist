import { useState } from 'react';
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import { toast } from 'sonner';
import { 
  Users, 
  UserPlus, 
  UserMinus,
  Target,
  Anchor,
  Wrench,
  Sword,
  Star,
  Coins
} from 'lucide-react';

const CREW_NAMES = {
  tr: ['Ahmet', 'Mehmet', 'Hasan', 'Ali', 'Yusuf', 'İbrahim', 'Mustafa', 'Osman', 'Kemal', 'Selim'],
  en: ['Jack', 'William', 'James', 'Thomas', 'Henry', 'George', 'Edward', 'Robert', 'Charles', 'John']
};

const CrewPage = () => {
  const { player, hireCrew, fireCrew, language } = useGame();
  const { t } = useTranslation(language);
  const [hiring, setHiring] = useState(false);
  const [firing, setFiring] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState('');
  const [crewName, setCrewName] = useState('');

  if (!player) {
    return (
      <GameLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </GameLayout>
    );
  }

  const roleIcons = {
    topcu: Target,
    dumenci: Anchor,
    tamirci: Wrench,
    savasci: Sword
  };

  const roleColors = {
    topcu: 'text-red-500',
    dumenci: 'text-blue-500',
    tamirci: 'text-emerald-500',
    savasci: 'text-purple-500'
  };

  const hireCosts = {
    topcu: 200,
    dumenci: 150,
    tamirci: 180,
    savasci: 250
  };

  const handleHire = async () => {
    if (!selectedRole || !crewName) {
      toast.error(language === 'tr' ? 'Lütfen rol ve isim seçin' : 'Please select role and name');
      return;
    }

    setHiring(true);
    try {
      await hireCrew(selectedRole, crewName);
      toast.success(language === 'tr' ? 'Tayfa kiralandı!' : 'Crew hired!');
      setDialogOpen(false);
      setSelectedRole('');
      setCrewName('');
    } catch (error) {
      toast.error(error);
    } finally {
      setHiring(false);
    }
  };

  const handleFire = async (crewId) => {
    setFiring(crewId);
    try {
      await fireCrew(crewId);
      toast.success(language === 'tr' ? 'Tayfa çıkarıldı' : 'Crew dismissed');
    } catch (error) {
      toast.error(error);
    } finally {
      setFiring(null);
    }
  };

  const generateRandomName = () => {
    const names = CREW_NAMES[language] || CREW_NAMES.tr;
    const randomName = names[Math.floor(Math.random() * names.length)];
    setCrewName(randomName);
  };

  return (
    <GameLayout>
      <div className="space-y-8" data-testid="crew-page">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <Users className="w-10 h-10 text-blue-500" />
            </div>
            <div>
              <h1 className="font-cinzel text-3xl font-bold text-white">{t('crew')}</h1>
              <p className="text-slate-400">
                {player.crew.length} / {player.ship.crew_capacity}
              </p>
            </div>
          </div>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button 
                className="btn-pirate"
                disabled={player.crew.length >= player.ship.crew_capacity}
                data-testid="hire-crew-btn"
              >
                <UserPlus className="w-5 h-5 mr-2" />
                {t('hireCrew')}
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-slate-900 border-slate-800">
              <DialogHeader>
                <DialogTitle className="font-cinzel text-xl text-white">{t('hireCrew')}</DialogTitle>
              </DialogHeader>
              
              <div className="space-y-4 pt-4">
                {/* Role Selection */}
                <div>
                  <label className="text-sm text-slate-400 mb-2 block">{t('crewRole')}</label>
                  <Select value={selectedRole} onValueChange={setSelectedRole}>
                    <SelectTrigger className="bg-slate-950 border-slate-800" data-testid="role-select">
                      <SelectValue placeholder={language === 'tr' ? 'Rol seçin' : 'Select role'} />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-slate-800">
                      {Object.entries(hireCosts).map(([role, cost]) => (
                        <SelectItem key={role} value={role}>
                          <div className="flex items-center justify-between w-full">
                            <span>{t(`roles.${role}`)}</span>
                            <span className="text-amber-500 ml-4">{cost} {t('gold')}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Name Input */}
                <div>
                  <label className="text-sm text-slate-400 mb-2 block">
                    {language === 'tr' ? 'Tayfa İsmi' : 'Crew Name'}
                  </label>
                  <div className="flex gap-2">
                    <Input
                      value={crewName}
                      onChange={(e) => setCrewName(e.target.value)}
                      placeholder={language === 'tr' ? 'İsim girin' : 'Enter name'}
                      className="bg-slate-950 border-slate-800"
                      data-testid="crew-name-input"
                    />
                    <Button
                      variant="outline"
                      onClick={generateRandomName}
                      className="border-slate-700 hover:bg-slate-800"
                    >
                      🎲
                    </Button>
                  </div>
                </div>

                {/* Cost Display */}
                {selectedRole && (
                  <div className="flex items-center justify-between p-3 bg-slate-950 rounded-lg">
                    <span className="text-slate-400">{language === 'tr' ? 'Maliyet' : 'Cost'}</span>
                    <div className="flex items-center gap-2">
                      <Coins className="w-4 h-4 text-amber-500" />
                      <span className={player.gold >= hireCosts[selectedRole] ? 'text-emerald-500' : 'text-red-500'}>
                        {hireCosts[selectedRole]}
                      </span>
                    </div>
                  </div>
                )}

                <Button
                  onClick={handleHire}
                  disabled={hiring || !selectedRole || !crewName || player.gold < hireCosts[selectedRole]}
                  className="btn-pirate w-full"
                  data-testid="confirm-hire-btn"
                >
                  {hiring ? '...' : t('hireCrew')}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Crew List */}
        {player.crew.length === 0 ? (
          <div className="card-game text-center py-16">
            <Users className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <h3 className="text-xl text-slate-400 mb-2">
              {language === 'tr' ? 'Henüz tayfa yok' : 'No crew yet'}
            </h3>
            <p className="text-slate-500">
              {language === 'tr' ? 'Tayfa kiralamak için yukarıdaki butona tıklayın' : 'Click the button above to hire crew'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {player.crew.map((member) => {
              const RoleIcon = roleIcons[member.role] || Users;
              return (
                <div 
                  key={member.crew_id} 
                  className="card-game group"
                  data-testid={`crew-member-${member.crew_id}`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center ${roleColors[member.role]}`}>
                        <RoleIcon className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-white">{member.name}</h3>
                        <p className="text-sm text-slate-500">{t(`roles.${member.role}`)}</p>
                      </div>
                    </div>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleFire(member.crew_id)}
                      disabled={firing === member.crew_id}
                      className="text-red-400 hover:text-red-300 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                      data-testid={`fire-crew-${member.crew_id}`}
                    >
                      <UserMinus className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Star className="w-4 h-4 text-amber-500" />
                        <span className="text-sm text-slate-400">{t('crewSkill')}</span>
                      </div>
                      <div className="flex gap-1">
                        {[...Array(5)].map((_, i) => (
                          <div 
                            key={i}
                            className={`w-4 h-4 rounded ${i < member.skill ? 'bg-amber-500' : 'bg-slate-700'}`}
                          />
                        ))}
                      </div>
                    </div>
                    
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm text-slate-400">{t('crewMorale')}</span>
                      </div>
                      <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all ${
                            member.morale > 70 ? 'bg-emerald-500' : member.morale > 30 ? 'bg-amber-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${member.morale}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Role Info */}
        <div className="card-game">
          <h2 className="font-cinzel text-xl font-semibold text-white mb-6">
            {language === 'tr' ? 'Tayfa Rolleri' : 'Crew Roles'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(roleIcons).map(([role, Icon]) => (
              <div key={role} className="flex items-center gap-3 p-4 bg-slate-950 rounded-lg">
                <Icon className={`w-8 h-8 ${roleColors[role]}`} />
                <div>
                  <p className="font-semibold text-white">{t(`roles.${role}`)}</p>
                  <p className="text-xs text-slate-500">
                    {role === 'topcu' && (language === 'tr' ? '+Top hasarı' : '+Cannon damage')}
                    {role === 'dumenci' && (language === 'tr' ? '+Manevra' : '+Maneuver')}
                    {role === 'tamirci' && (language === 'tr' ? '+Tamir hızı' : '+Repair speed')}
                    {role === 'savasci' && (language === 'tr' ? '+Abordaj gücü' : '+Boarding power')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </GameLayout>
  );
};

export default CrewPage;
