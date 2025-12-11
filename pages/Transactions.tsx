import React, { useState } from 'react';
import { BankAccount, Transaction, TransactionType } from '../types';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../constants';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Plus, Search, Trash2 } from 'lucide-react';
import { addTransaction, deleteTransaction, updateAccount } from '../services/db';

interface TransactionsProps {
  accounts: BankAccount[];
  transactions: Transaction[];
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  setAccounts: React.Dispatch<React.SetStateAction<BankAccount[]>>;
  userId: string;
}

export const Transactions: React.FC<TransactionsProps> = ({ accounts, transactions, setTransactions, setAccounts, userId }) => {
  const [filter, setFilter] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const [newTx, setNewTx] = useState<Partial<Transaction>>({
    type: TransactionType.EXPENSE,
    date: new Date().toISOString().split('T')[0],
    amount: 0,
    category: EXPENSE_CATEGORIES[0],
    accountId: accounts[0]?.id || ''
  });

  const filteredTransactions = transactions
    .filter(t => t.note.includes(filter) || t.category.includes(filter))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleSubmit = async () => {
    if (!newTx.amount || !newTx.accountId || !newTx.category) return;
    setIsLoading(true);

    try {
      const transaction: Transaction = {
        id: crypto.randomUUID(), // Will be overwritten by DB ID or used as ref
        accountId: newTx.accountId,
        date: new Date(newTx.date!).toISOString(),
        amount: Number(newTx.amount),
        type: newTx.type!,
        category: newTx.category,
        note: newTx.note || ''
      };

      // 1. Save Transaction
      const savedTx = await addTransaction(userId, transaction);

      // 2. Update Account Balance
      const account = accounts.find(a => a.id === transaction.accountId);
      if (account) {
        const change = transaction.type === TransactionType.INCOME ? transaction.amount : -transaction.amount;
        const updatedAccount = { ...account, balance: account.balance + change };
        
        await updateAccount(userId, updatedAccount);
        setAccounts(prev => prev.map(a => a.id === updatedAccount.id ? updatedAccount : a));
      }

      setTransactions([savedTx, ...transactions]);
      
      setIsAdding(false);
      setNewTx({
        type: TransactionType.EXPENSE,
        date: new Date().toISOString().split('T')[0],
        amount: 0,
        category: EXPENSE_CATEGORIES[0],
        accountId: accounts[0]?.id || ''
      });
    } catch (e) {
      console.error("Failed to add transaction", e);
      alert("新增失敗，請重試");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    const tx = transactions.find(t => t.id === id);
    if(!tx) return;

    if(confirm('確定要刪除此紀錄並回滾餘額嗎？')) {
        try {
          await deleteTransaction(userId, id);
          
          // Rollback balance
          const account = accounts.find(a => a.id === tx.accountId);
          if (account) {
             const rollback = tx.type === TransactionType.INCOME ? -tx.amount : tx.amount;
             const updatedAccount = { ...account, balance: account.balance + rollback };
             await updateAccount(userId, updatedAccount);
             setAccounts(prev => prev.map(a => a.id === updatedAccount.id ? updatedAccount : a));
          }

          setTransactions(prev => prev.filter(t => t.id !== id));
        } catch (e) {
          console.error("Delete failed", e);
          alert("刪除失敗");
        }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-900">收支紀錄</h2>
        <div className="flex gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="搜尋備註或分類..."
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          <Button onClick={() => setIsAdding(true)}>
            <Plus className="h-4 w-4 mr-2" /> 新增
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-gray-700 uppercase bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3">日期</th>
                  <th className="px-6 py-3">分類</th>
                  <th className="px-6 py-3">備註</th>
                  <th className="px-6 py-3">帳戶</th>
                  <th className="px-6 py-3 text-right">金額</th>
                  <th className="px-6 py-3 text-center">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map(t => {
                  const accountName = accounts.find(a => a.id === t.accountId)?.name || '未知帳戶';
                  return (
                    <tr key={t.id} className="bg-white border-b hover:bg-gray-50">
                      <td className="px-6 py-4">{new Date(t.date).toLocaleDateString()}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          t.type === 'INCOME' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {t.category}
                        </span>
                      </td>
                      <td className="px-6 py-4">{t.note}</td>
                      <td className="px-6 py-4 text-gray-500">{accountName}</td>
                      <td className={`px-6 py-4 text-right font-medium ${
                        t.type === 'INCOME' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {t.type === 'INCOME' ? '+' : '-'}${t.amount.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button onClick={() => handleDelete(t.id)} className="text-gray-400 hover:text-red-600">
                            <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredTransactions.length === 0 && (
              <div className="p-8 text-center text-gray-500">無符合條件的紀錄</div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Add Transaction Modal */}
      {isAdding && (
        <div className="fixed inset-0 z-50 bg-gray-900/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-bold">新增紀錄</h3>
              <div className="flex gap-2">
                <button
                  className={`px-3 py-1 rounded-full text-sm font-medium ${newTx.type === 'EXPENSE' ? 'bg-red-100 text-red-700' : 'text-gray-500'}`}
                  onClick={() => setNewTx({ ...newTx, type: TransactionType.EXPENSE, category: EXPENSE_CATEGORIES[0] })}
                >支出</button>
                <button
                  className={`px-3 py-1 rounded-full text-sm font-medium ${newTx.type === 'INCOME' ? 'bg-green-100 text-green-700' : 'text-gray-500'}`}
                  onClick={() => setNewTx({ ...newTx, type: TransactionType.INCOME, category: INCOME_CATEGORIES[0] })}
                >收入</button>
              </div>
            </div>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">日期</label>
                  <input
                    type="date"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    value={newTx.date}
                    onChange={e => setNewTx({ ...newTx, date: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">金額</label>
                  <input
                    type="number"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    value={newTx.amount || ''}
                    onChange={e => setNewTx({ ...newTx, amount: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">分類</label>
                <div className="grid grid-cols-4 gap-2">
                  {(newTx.type === 'EXPENSE' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map(cat => (
                    <button
                      key={cat}
                      className={`px-2 py-1.5 text-xs rounded border ${
                        newTx.category === cat 
                          ? 'border-blue-500 bg-blue-50 text-blue-700' 
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                      onClick={() => setNewTx({ ...newTx, category: cat })}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">帳戶</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  value={newTx.accountId}
                  onChange={e => setNewTx({ ...newTx, accountId: e.target.value })}
                >
                  {accounts.map(acc => (
                    <option key={acc.id} value={acc.id}>{acc.name} (${acc.balance})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">備註</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  value={newTx.note}
                  onChange={e => setNewTx({ ...newTx, note: e.target.value })}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button variant="secondary" className="flex-1" onClick={() => setIsAdding(false)} disabled={isLoading}>取消</Button>
                <Button className="flex-1" onClick={handleSubmit} isLoading={isLoading}>儲存</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};