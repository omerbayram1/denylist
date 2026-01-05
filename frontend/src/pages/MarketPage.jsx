import { useState } from 'react';
import { useGame } from '../contexts/GameContext';
import { useTranslation } from '../i18n/translations';
import GameLayout from '../components/layout/GameLayout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { toast } from 'sonner';
import { 
  Store, 
  Coins,
  Package,
  ShoppingCart,
  TrendingUp,
  TrendingDown,
  ArrowLeftRight
} from 'lucide-react';

const MarketPage = () => {
  const { player, trade, language } = useGame();
  const { t } = useTranslation(language);
  const [trading, setTrading] = useState(false);
  const [quantities, setQuantities] = useState({});

  if (!player) {
    return (
      <GameLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </GameLayout>
    );
  }

  const marketItems = [
    { id: 'food', buyPrice: 10, sellPrice: 7, icon: '🍖' },
    { id: 'wood', buyPrice: 20, sellPrice: 14, icon: '🪵' },
    { id: 'iron', buyPrice: 35, sellPrice: 24, icon: '⚙️' },
    { id: 'silk', buyPrice: 75, sellPrice: 52, icon: '🧵' },
    { id: 'spice', buyPrice: 120, sellPrice: 84, icon: '🌶️' },
    { id: 'gems', buyPrice: 300, sellPrice: 210, icon: '💎' },
  ];

  const handleTrade = async (item, action) => {
    const quantity = parseInt(quantities[item] || 1);
    if (quantity <= 0) {
      toast.error(language === 'tr' ? 'Geçersiz miktar' : 'Invalid quantity');
      return;
    }

    setTrading(true);
    try {
      await trade(item, quantity, action);
      toast.success(
        action === 'buy' 
          ? (language === 'tr' ? 'Satın alındı!' : 'Purchased!') 
          : (language === 'tr' ? 'Satıldı!' : 'Sold!')
      );
      setQuantities({ ...quantities, [item]: '' });
    } catch (error) {
      toast.error(error);
    } finally {
      setTrading(false);
    }
  };

  const cargoUsed = Object.values(player.inventory).reduce((a, b) => a + b, 0);
  const cargoRemaining = player.ship.cargo_capacity - cargoUsed;

  return (
    <GameLayout>
      <div className="space-y-8" data-testid="market-page">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-emerald-500/10 flex items-center justify-center">
              <Store className="w-10 h-10 text-emerald-500" />
            </div>
            <div>
              <h1 className="font-cinzel text-3xl font-bold text-white">{t('market')}</h1>
              <p className="text-slate-400">
                {language === 'tr' ? 'Mal al sat, zengin ol' : 'Trade goods, get rich'}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="stat-panel" data-testid="gold-display">
              <div className="flex items-center gap-2">
                <Coins className="w-5 h-5 text-amber-500" />
                <span className="text-xl font-bold text-amber-500">{player.gold}</span>
              </div>
              <span className="text-xs text-slate-500">{t('gold')}</span>
            </div>
            <div className="stat-panel" data-testid="cargo-display">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-blue-500" />
                <span className="text-xl font-bold text-blue-500">{cargoRemaining}</span>
              </div>
              <span className="text-xs text-slate-500">{language === 'tr' ? 'Boş Alan' : 'Free Space'}</span>
            </div>
          </div>
        </div>

        {/* Current Inventory */}
        <div className="card-game">
          <h2 className="font-cinzel text-xl font-semibold text-white mb-4 flex items-center gap-2">
            <Package className="w-5 h-5 text-blue-500" />
            {t('inventory')}
          </h2>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
            {Object.entries(player.inventory).map(([item, qty]) => (
              <div key={item} className="text-center p-4 bg-slate-950 rounded-lg">
                <p className="text-2xl mb-1">{marketItems.find(m => m.id === item)?.icon || '📦'}</p>
                <p className="text-sm text-slate-400">{t(`items.${item}`)}</p>
                <p className="text-xl font-bold text-white">{qty}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Market Items */}
        <div className="space-y-4">
          <h2 className="font-cinzel text-xl font-semibold text-white flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-emerald-500" />
            {language === 'tr' ? 'Pazar Ürünleri' : 'Market Items'}
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {marketItems.map((item) => {
              const playerQty = player.inventory[item.id] || 0;
              const qty = parseInt(quantities[item.id]) || 1;
              const canBuy = player.gold >= item.buyPrice * qty && cargoRemaining >= qty;
              const canSell = playerQty >= qty;
              
              return (
                <div key={item.id} className="card-game" data-testid={`market-item-${item.id}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{item.icon}</span>
                      <div>
                        <h3 className="font-semibold text-white">{t(`items.${item.id}`)}</h3>
                        <p className="text-sm text-slate-500">
                          {language === 'tr' ? 'Envanter' : 'Owned'}: {playerQty}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="bg-slate-950 p-3 rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <TrendingUp className="w-4 h-4 text-emerald-500" />
                        <span className="text-xs text-slate-500">{t('buy')}</span>
                      </div>
                      <span className="text-lg font-bold text-emerald-500">{item.buyPrice}</span>
                    </div>
                    <div className="bg-slate-950 p-3 rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <TrendingDown className="w-4 h-4 text-red-500" />
                        <span className="text-xs text-slate-500">{t('sell')}</span>
                      </div>
                      <span className="text-lg font-bold text-red-500">{item.sellPrice}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 mb-4">
                    <Input
                      type="number"
                      min="1"
                      value={quantities[item.id] || ''}
                      onChange={(e) => setQuantities({ ...quantities, [item.id]: e.target.value })}
                      placeholder="1"
                      className="bg-slate-950 border-slate-800 w-20 text-center"
                      data-testid={`quantity-${item.id}`}
                    />
                    <span className="text-slate-500 text-sm">{t('quantity')}</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      onClick={() => handleTrade(item.id, 'buy')}
                      disabled={trading || !canBuy}
                      className={`${canBuy ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-slate-700'} text-white`}
                      data-testid={`buy-${item.id}`}
                    >
                      <TrendingUp className="w-4 h-4 mr-1" />
                      {t('buy')}
                    </Button>
                    <Button
                      onClick={() => handleTrade(item.id, 'sell')}
                      disabled={trading || !canSell}
                      className={`${canSell ? 'bg-red-600 hover:bg-red-500' : 'bg-slate-700'} text-white`}
                      data-testid={`sell-${item.id}`}
                    >
                      <TrendingDown className="w-4 h-4 mr-1" />
                      {t('sell')}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Trading Tips */}
        <div className="card-game">
          <h3 className="font-semibold text-amber-500 mb-4 flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5" />
            {language === 'tr' ? 'Ticaret İpuçları' : 'Trading Tips'}
          </h3>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>• {language === 'tr' ? 'Satış fiyatı alış fiyatının %70\'i kadardır' : 'Sell price is 70% of buy price'}</li>
            <li>• {language === 'tr' ? 'Nadir mallar (ipek, baharat, mücevher) daha karlı' : 'Rare goods (silk, spice, gems) are more profitable'}</li>
            <li>• {language === 'tr' ? 'Kargo kapasitenizi kontrol edin' : 'Check your cargo capacity'}</li>
            <li>• {language === 'tr' ? 'Farklı limanlarda fiyatlar değişebilir' : 'Prices may vary at different ports'}</li>
          </ul>
        </div>
      </div>
    </GameLayout>
  );
};

export default MarketPage;
