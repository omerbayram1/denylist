import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useGame } from '../../contexts/GameContext';
import { useTranslation } from '../../i18n/translations';
import { Button } from '../ui/button';
import { 
  Anchor, 
  LayoutDashboard, 
  Ship, 
  Users, 
  Map, 
  Sword, 
  Store, 
  Trophy, 
  LogOut,
  Menu,
  X,
  Globe,
  Coins,
  Diamond,
  Shield,
  ShoppingBag
} from 'lucide-react';

const GameLayout = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, player, language, logout, updateLanguage } = useGame();
  const { t } = useTranslation(language);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: t('dashboard') },
    { path: '/ship', icon: Ship, label: t('ship') },
    { path: '/crew', icon: Users, label: t('crew') },
    { path: '/map', icon: Map, label: t('map') },
    { path: '/battle', icon: Sword, label: t('battle') },
    { path: '/market', icon: Store, label: t('market') },
    { path: '/leaderboard', icon: Trophy, label: t('leaderboard') },
  ];

  // Add admin link if user is admin
  const isAdmin = user?.is_admin || user?.email === 'kordugumm42@gmail.com';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const toggleLanguage = () => {
    const newLang = language === 'tr' ? 'en' : 'tr';
    updateLanguage(newLang);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex">
      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-slate-900 border-b border-slate-800 px-4 py-3">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg hover:bg-slate-800 transition-colors"
            data-testid="mobile-menu-btn"
          >
            <Menu className="w-6 h-6 text-slate-300" />
          </button>
          
          <div className="flex items-center gap-2">
            <Anchor className="w-6 h-6 text-amber-500" />
            <span className="font-cinzel text-lg font-bold text-white">{t('appName')}</span>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-amber-500">
              <Coins className="w-4 h-4" />
              <span className="font-bold text-sm">{player?.gold || 0}</span>
            </div>
            <div className="flex items-center gap-1 text-cyan-500">
              <Diamond className="w-4 h-4" />
              <span className="font-bold text-sm">{player?.diamonds || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="md:hidden fixed inset-0 bg-black/50 z-50"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed md:static inset-y-0 left-0 z-50
        w-64 bg-slate-900 border-r border-slate-800
        transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-6 border-b border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Anchor className="w-8 h-8 text-amber-500" />
                <span className="font-cinzel text-xl font-bold text-white">{t('appName')}</span>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="md:hidden p-2 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
          </div>

          {/* Player Info */}
          {player && (
            <div className="p-4 border-b border-slate-800">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
                  <span className="font-cinzel text-lg font-bold text-amber-500">
                    {player.name?.[0]?.toUpperCase() || 'K'}
                  </span>
                </div>
                <div>
                  <p className="font-semibold text-white">{player.name}</p>
                  <p className="text-xs text-slate-500">
                    {t('level')} {player.level}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1 text-amber-500">
                  <Coins className="w-4 h-4" />
                  <span className="font-bold">{player.gold}</span>
                </div>
                <div className="flex items-center gap-1 text-cyan-500">
                  <Diamond className="w-4 h-4" />
                  <span className="font-bold">{player.diamonds}</span>
                </div>
              </div>
            </div>
          )}

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`
                    flex items-center gap-3 px-4 py-3 rounded-lg transition-all
                    ${isActive 
                      ? 'bg-amber-500/10 text-amber-500 border border-amber-500/30' 
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }
                  `}
                  data-testid={`nav-${item.path.substring(1)}`}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
            
            {/* Admin Link */}
            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setSidebarOpen(false)}
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-lg transition-all
                  ${location.pathname === '/admin'
                    ? 'bg-red-500/10 text-red-500 border border-red-500/30' 
                    : 'text-red-400 hover:bg-red-500/10 hover:text-red-300'
                  }
                `}
                data-testid="nav-admin"
              >
                <Shield className="w-5 h-5" />
                <span className="font-medium">{t('admin')}</span>
              </Link>
            )}
          </nav>

          {/* Footer Actions */}
          <div className="p-4 border-t border-slate-800 space-y-2">
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-3 w-full px-4 py-3 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
              data-testid="sidebar-language-toggle"
            >
              <Globe className="w-5 h-5" />
              <span className="font-medium">{language === 'tr' ? 'English' : 'Türkçe'}</span>
            </button>
            
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 w-full px-4 py-3 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors"
              data-testid="logout-btn"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-medium">{t('logout')}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-h-screen md:pt-0 pt-16">
        <div className="p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
};

export default GameLayout;
