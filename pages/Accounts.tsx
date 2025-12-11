import React, { useState } from 'react';
import { BankAccount } from '../types';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import { addAccount, updateAccount, deleteAccount } from '../services/db';

interface AccountsProps {
  accounts: BankAccount[];
  setAccounts: React.Dispatch<React.SetStateAction<BankAccount[]>>;
  userId: string;
}

export const Accounts: React.FC<AccountsProps> = ({ accounts, setAccounts, userId }) => {
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<BankAccount>>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    if (!formData.name || formData.balance === undefined) return;
    setIsLoading(true);

    try {
      if (isEditing === 'new') {
        const newAccount: BankAccount = {
          id: crypto.randomUUID(),
          name: formData.name,
          balance: Number(formData.balance),
          currency: formData.currency || 'TWD',
          color: 'bg-blue-500' 
        };
        await addAccount(userId, newAccount);
        setAccounts([...accounts, newAccount]);
      } else {
        const updated = { ...accounts.find(a => a.id === isEditing)!, ...formData } as BankAccount;
        await updateAccount(userId, updated);
        setAccounts(accounts.map(acc => acc.id === isEditing ? updated : acc));
      }
      setIsEditing(null);
      setFormData({});
    } catch (e) {
      console.error("Error saving account", e);
      alert("儲存失敗，請檢查網路連線");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('確定要刪除此帳戶嗎？相關交易紀錄不會被刪除，但會失去連結。')) {
      try {
        await deleteAccount(userId, id);
        setAccounts(accounts.filter(a => a.id !== id));
      } catch (e) {
        console.error("Error deleting", e);
        alert("刪除失敗");
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">帳戶管理</h2>
        <Button onClick={() => { setIsEditing('new'); setFormData({ currency: 'TWD', balance: 0 }); }}>
          <Plus className="h-4 w-4 mr-2" /> 新增帳戶
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {accounts.map(account => (
          <Card key={account.id} className="relative group overflow-hidden">
            <div className={`h-2 w-full ${account.color}`} />
            <CardContent>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-bold text-lg text-gray-900">{account.name}</h3>
                  <p className="text-sm text-gray-500">{account.currency}</p>
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => { setIsEditing(account.id); setFormData(account); }}
                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button 
                    onClick={() => handleDelete(account.id)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-900">
                ${account.balance.toLocaleString()}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Modal / Form Overlay */}
      {isEditing && (
        <div className="fixed inset-0 z-50 bg-gray-900/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <CardHeader title={isEditing === 'new' ? '新增帳戶' : '編輯帳戶'} />
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">帳戶名稱</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  value={formData.name || ''}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">餘額</label>
                <input
                  type="number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  value={formData.balance ?? ''}
                  onChange={e => setFormData({ ...formData, balance: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">幣別</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  value={formData.currency || 'TWD'}
                  onChange={e => setFormData({ ...formData, currency: e.target.value })}
                >
                  <option value="TWD">台幣 (TWD)</option>
                  <option value="USD">美金 (USD)</option>
                  <option value="JPY">日幣 (JPY)</option>
                </select>
              </div>
              <div className="flex gap-3 pt-4">
                <Button variant="secondary" className="flex-1" onClick={() => setIsEditing(null)} disabled={isLoading}>取消</Button>
                <Button className="flex-1" onClick={handleSave} isLoading={isLoading}>儲存</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};