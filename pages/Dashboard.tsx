import React, { useEffect, useState } from 'react';
import { BankAccount, Transaction, StockHolding } from '../types';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { DollarSign, TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { getFinancialAdvice } from '../services/geminiService';
import { Button } from '../components/ui/Button';

interface DashboardProps {
  accounts: BankAccount[];
  transactions: Transaction[];
  stocks: StockHolding[];
}

export const Dashboard: React.FC<DashboardProps> = ({ accounts, transactions, stocks }) => {
  const [advice, setAdvice] = useState<string>('');
  const [loadingAdvice, setLoadingAdvice] = useState(false);

  const totalCash = accounts.reduce((sum, acc) => sum + (acc.currency === 'TWD' ? acc.balance : acc.balance * 30), 0);
  
  const totalStockValue = stocks.reduce((sum, stock) => {
    const price = stock.currentPrice || stock.averageCost;
    const value = stock.shares * price;
    return sum + (stock.currency === 'TWD' ? value : value * 30);
  }, 0);

  const totalAssets = totalCash + totalStockValue;

  const thisMonthTransactions = transactions.filter(t => {
    const d = new Date(t.date);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const income = thisMonthTransactions
    .filter(t => t.type === 'INCOME')
    .reduce((sum, t) => sum + t.amount, 0);

  const expense = thisMonthTransactions
    .filter(t => t.type === 'EXPENSE')
    .reduce((sum, t) => sum + t.amount, 0);

  const fetchAdvice = async () => {
    setLoadingAdvice(true);
    const summary = `
      總資產: ${totalAssets.toFixed(0)} TWD
      現金: ${totalCash.toFixed(0)} TWD
      股票市值: ${totalStockValue.toFixed(0)} TWD
      本月收入: ${income}
      本月支出: ${expense}
      持有股票數: ${stocks.length}
    `;
    const result = await getFinancialAdvice(summary);
    setAdvice(result);
    setLoadingAdvice(false);
  };

  useEffect(() => {
    // Initial fetch if we have an API key, otherwise user can trigger manually
    if(process.env.API_KEY) fetchAdvice();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">歡迎回來</h2>
        <p className="text-gray-500">這是您的即時財務概況</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-l-4 border-blue-500">
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">總資產 (約當台幣)</p>
              <h3 className="text-2xl font-bold text-gray-900 mt-1">${totalAssets.toLocaleString()}</h3>
            </div>
            <div className="bg-blue-100 p-3 rounded-full">
              <DollarSign className="h-6 w-6 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-green-500">
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">本月收入</p>
              <h3 className="text-2xl font-bold text-gray-900 mt-1 flex items-center">
                ${income.toLocaleString()}
                <ArrowUpRight className="h-4 w-4 text-green-500 ml-2" />
              </h3>
            </div>
            <div className="bg-green-100 p-3 rounded-full">
              <TrendingUp className="h-6 w-6 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-red-500">
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">本月支出</p>
              <h3 className="text-2xl font-bold text-gray-900 mt-1 flex items-center">
                ${expense.toLocaleString()}
                <ArrowDownRight className="h-4 w-4 text-red-500 ml-2" />
              </h3>
            </div>
            <div className="bg-red-100 p-3 rounded-full">
              <ArrowDownRight className="h-6 w-6 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AI Advice Section */}
      <Card className="bg-gradient-to-r from-indigo-50 to-blue-50 border-indigo-100">
        <CardHeader 
          title="AI 財務顧問" 
          subtitle="基於您的資產狀況提供的即時建議"
          action={
            <Button size="sm" variant="ghost" onClick={fetchAdvice} isLoading={loadingAdvice}>
              重新分析
            </Button>
          }
        />
        <CardContent>
          {loadingAdvice ? (
            <div className="space-y-2">
              <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
            </div>
          ) : (
            <div className="prose prose-sm max-w-none text-gray-700">
              <div className="whitespace-pre-line">{advice || "請點擊重新分析來獲取建議。"}</div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <Card className="h-full">
          <CardHeader title="近期交易" />
          <CardContent>
            {transactions.length === 0 ? (
              <p className="text-gray-500 text-center py-4">尚無交易紀錄</p>
            ) : (
              <div className="space-y-4">
                {transactions.slice(0, 5).map(t => (
                  <div key={t.id} className="flex justify-between items-center pb-3 border-b border-gray-100 last:border-0 last:pb-0">
                    <div>
                      <p className="font-medium text-gray-900">{t.category}</p>
                      <p className="text-xs text-gray-500">{new Date(t.date).toLocaleDateString()} · {t.note}</p>
                    </div>
                    <span className={`font-semibold ${t.type === 'INCOME' ? 'text-green-600' : 'text-red-600'}`}>
                      {t.type === 'INCOME' ? '+' : '-'}${t.amount.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Accounts Summary */}
        <Card className="h-full">
          <CardHeader title="帳戶列表" />
          <CardContent>
            <div className="space-y-3">
              {accounts.map(acc => (
                <div key={acc.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${acc.color}`} />
                    <div>
                      <p className="font-medium text-gray-900">{acc.name}</p>
                      <p className="text-xs text-gray-500">{acc.currency}</p>
                    </div>
                  </div>
                  <p className="font-semibold text-gray-900">${acc.balance.toLocaleString()}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
