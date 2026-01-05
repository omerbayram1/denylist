import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useGame } from '../contexts/GameContext';
import { useTranslation } from '../i18n/translations';
import { Button } from '../components/ui/button';
import { Anchor, Sword, Ship, Users, Crown, Globe, Sparkles } from 'lucide-react';

const LandingPage = () => {
  const navigate = useNavigate();
  const { user, loading, language, updateLanguage } = useGame();
  const { t } = useTranslation(language);
  const [isAnimated, setIsAnimated] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard');
    }
    setIsAnimated(true);
  }, [user, loading, navigate]);

  const toggleLanguage = () => {
    const newLang = language === 'tr' ? 'en' : 'tr';
    updateLanguage(newLang);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 relative overflow-hidden noise-overlay">
      {/* Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center opacity-20"
        style={{ 
          backgroundImage: `url('https://images.unsplash.com/photo-1724880713703-469fec3eebf1?crop=entropy&cs=srgb&fm=jpg&q=85')` 
        }}
      />
      
      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-slate-900/70 to-slate-950" />
      
      {/* Header */}
      <header className="relative z-10 flex justify-between items-center p-6 md:p-8">
        <div className="flex items-center gap-3">
          <Anchor className="w-8 h-8 text-amber-500" />
          <span className="font-cinzel text-xl md:text-2xl font-bold text-white">
            {t('appName')}
          </span>
        </div>
        
        <div className="flex items-center gap-4">
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800/50 hover:bg-slate-700/50 transition-colors"
            data-testid="language-toggle"
          >
            <Globe className="w-4 h-4 text-slate-400" />
            <span className="text-sm text-slate-300 uppercase">{language}</span>
          </button>
          
          <Link to="/login">
            <Button className="btn-secondary" data-testid="login-btn">
              {t('login')}
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 flex flex-col items-center justify-center min-h-[80vh] px-6 text-center">
        <div className={`transition-all duration-1000 ${isAnimated ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500/10 border border-amber-500/30 rounded-full mb-6">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span className="text-sm text-amber-400">
              {language === 'tr' ? '3D Savaş Sistemi ile Yenilendi!' : 'Now with 3D Battle System!'}
            </span>
          </div>
          
          {/* Title */}
          <h1 className="font-cinzel text-5xl md:text-7xl lg:text-8xl font-black tracking-tighter text-white mb-6">
            <span className="text-gold-gradient">{t('heroTitle')}</span>
          </h1>
          
          {/* Subtitle */}
          <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-12 leading-relaxed">
            {t('heroSubtitle')}
          </p>
          
          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/login">
              <Button
                className="btn-pirate text-lg md:text-xl px-12 py-6"
                data-testid="start-adventure-btn"
              >
                <Ship className="w-6 h-6 mr-3" />
                {t('startAdventure')}
              </Button>
            </Link>
          </div>
        </div>

        {/* Animated Ship */}
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 animate-wave opacity-30">
          <Ship className="w-32 h-32 text-amber-500/50" />
        </div>
      </main>

      {/* Features Section */}
      <section className="relative z-10 py-20 px-6">
        <h2 className="font-cinzel text-3xl md:text-4xl font-bold text-center text-amber-500 mb-16">
          {t('features')}
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-7xl mx-auto">
          {/* Feature 1 */}
          <div className="card-game group" data-testid="feature-ships">
            <div className="w-14 h-14 rounded-xl bg-amber-500/10 flex items-center justify-center mb-4 group-hover:bg-amber-500/20 transition-colors">
              <Ship className="w-7 h-7 text-amber-500" />
            </div>
            <h3 className="font-cinzel text-xl font-semibold text-white mb-2">
              {t('featureShips')}
            </h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              {t('featureShipsDesc')}
            </p>
          </div>

          {/* Feature 2 - 3D Battle */}
          <div className="card-game group border-red-500/30" data-testid="feature-battle">
            <div className="w-14 h-14 rounded-xl bg-red-500/10 flex items-center justify-center mb-4 group-hover:bg-red-500/20 transition-colors">
              <Sword className="w-7 h-7 text-red-500" />
            </div>
            <h3 className="font-cinzel text-xl font-semibold text-white mb-2">
              {t('featureBattle')}
            </h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              {t('featureBattleDesc')}
            </p>
            <span className="inline-block mt-2 px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded">NEW</span>
          </div>

          {/* Feature 3 */}
          <div className="card-game group" data-testid="feature-pvp">
            <div className="w-14 h-14 rounded-xl bg-purple-500/10 flex items-center justify-center mb-4 group-hover:bg-purple-500/20 transition-colors">
              <Users className="w-7 h-7 text-purple-500" />
            </div>
            <h3 className="font-cinzel text-xl font-semibold text-white mb-2">
              {t('featurePvP')}
            </h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              {t('featurePvPDesc')}
            </p>
          </div>

          {/* Feature 4 */}
          <div className="card-game group" data-testid="feature-alliance">
            <div className="w-14 h-14 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-4 group-hover:bg-emerald-500/20 transition-colors">
              <Crown className="w-7 h-7 text-emerald-500" />
            </div>
            <h3 className="font-cinzel text-xl font-semibold text-white mb-2">
              {t('featureAlliance')}
            </h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              {t('featureAllianceDesc')}
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 py-8 border-t border-slate-800">
        <div className="text-center text-slate-500 text-sm">
          <p>© 2025 {t('appName')} - {language === 'tr' ? 'Tüm Hakları Saklıdır' : 'All Rights Reserved'}</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
