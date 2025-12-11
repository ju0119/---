import React, { useState } from 'react';
import { StockHolding } from '../types';
import { updateStockPrices } from '../services/geminiService';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { RefreshCw, Plus, Trash2, TrendingUp, TrendingDown } from 'lucide-react';
import { addStock, deleteStock, updateStock } from '../services/db';

interface StocksProps {
  stocks: StockHolding[];
  setStocks: React.Dispatch<React.SetStateAction<StockHolding[]>>;
  userId: string;
}

export const Stocks: React.FC<StocksProps> = ({ stocks, setStocks, userId }) => {
  const [loading, setLoading] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [newStock, setNewStock] = useState<Partial<StockHolding>>({ currency: 'TWD' });

  const handleUpdatePrices = async () => {
    setLoading(true);
    const updates = await updateStockPrices(stocks);
    if (updates.length > 0) {
      // 1. Update in DB
      for (const update of updates) {
        const original = stocks.find(s => s.symbol === update.symbol);
        if (original) {
          await updateStock(userId, { ...original, ...update });
        }
      }
      
      // 2. Update Local
      setStocks(prev => prev.map(stock => {
        const update = updates.find(u => u.symbol === stock.symbol);
        return update ? { ...stock, ...update } : stock;
      }));
    } else {
        alert("更新失敗，請確認 API Key 是否設定正確。");
    }
    setLoading(false);
  };

  const handleAddStock = async () => {
    if (!newStock.symbol || !newStock.shares || !newStock.averageCost) return;
    
    setLoading(true);
    try {
      const stock: StockHolding = { 
        id: crypto.randomUUID(), 
        symbol: newStock.symbol.toUpperCase(),
        name: newStock.name || newStock.symbol.toUpperCase(),
        shares: Number(newStock.shares),
        averageCost: Number(newStock.averageCost),
        currency: newStock.currency || 'TWD',
        currentPrice: Number(newStock.averageCost), // Init with cost
        lastUpdated: new Date().toISOString()
      };

      await addStock(userId, stock);
      setStocks([...stocks, stock]);
      
      setIsAdding(false);
      setNewStock({ currency: 'TWD' });
    } catch (e) {
      console.error("Failed to add stock", e);
      alert("新增失敗");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('確定要刪除此持股嗎？')) {
      try {
        await deleteStock(userId, id);
        setStocks(stocks.filter(s => s.id !== id));
      } catch (e) {
        console.error("Delete failed", e);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">投資組合管理</h2>
          <p className="text-gray-500">管理您的台股與美股資產</p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={handleUpdatePrices} isLoading={loading}>
            <RefreshCw className="h-4 w-4 mr-2" />
            更新股價 (Gemini)
          </Button>
          <Button onClick={() => setIsAdding(true)}>
            <Plus className="h-4 w-4 mr-2" />
            新增持股
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stocks.map(stock => {
          const marketValue = stock.shares * (stock.currentPrice || stock.averageCost);
          const totalCost = stock.shares * stock.averageCost;
          const profit = marketValue - totalCost;
          const profitPercent = (profit / totalCost) * 100;
          const isPositive = profit >= 0;

          return (
            <Card key={stock.id} className="hover:shadow-md transition-shadow">
              <CardContent>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-lg text-gray-900">{stock.symbol}</h3>
                    <p className="text-sm text-gray-500">{stock.name}</p>
                  </div>
                  <div className={`flex items-center ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                    {isPositive ? <TrendingUp className="h-4 w-4 mr-1" /> : <TrendingDown className="h-4 w-4 mr-1" />}
                    <span className="font-bold">{profitPercent.toFixed(2)}%</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">現價</span>
                    <span className="font-medium">${stock.currentPrice?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">持股</span>
                    <span className="font-medium">{stock.shares.toLocaleString()} 股</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">市值</span>
                    <span className="font-bold text-gray-900">${marketValue.toLocaleString()} {stock.currency}</span>
                  </div>
                  <div className="pt-3 mt-3 border-t border-gray-100 flex justify-between items-center text-xs text-gray-400">
                    <span>更新於: {new Date(stock.lastUpdated || '').toLocaleTimeString()}</span>
                    <button onClick={() => handleDelete(stock.id)} className="text-red-400 hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

       {/* Add Stock Modal */}
       {isAdding && (
        <div className="fixed inset-0 z-50 bg-gray-900/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <div className="px-6 py-4 border-b border-gray-100">
              <h3 className="text-lg font-bold">新增持股</h3>
            </div>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">代號</label>
                  <input
                    type="text"
                    placeholder="e.g., 2330.TW"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg uppercase"
                    value={newStock.symbol || ''}
                    onChange={e => setNewStock({ ...newStock, symbol: e.target.value.toUpperCase() })}
                  />
                </div>
                 <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">幣別</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    value={newStock.currency}
                    onChange={e => setNewStock({ ...newStock, currency: e.target.value })}
                  >
                    <option value="TWD">TWD</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">名稱 (選填)</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  value={newStock.name || ''}
                  onChange={e => setNewStock({ ...newStock, name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">股數</label>
                  <input
                    type="number"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    value={newStock.shares || ''}
                    onChange={e => setNewStock({ ...newStock, shares: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">平均成本</label>
                  <input
                    type="number"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    value={newStock.averageCost || ''}
                    onChange={e => setNewStock({ ...newStock, averageCost: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <Button variant="secondary" className="flex-1" onClick={() => setIsAdding(false)} disabled={loading}>取消</Button>
                <Button className="flex-1" onClick={handleAddStock} isLoading={loading}>儲存</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};