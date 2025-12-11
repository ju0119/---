import React from 'react';
import { Transaction } from '../types';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';

interface ReportsProps {
  transactions: Transaction[];
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1', '#14b8a6'];

interface MonthlyData {
  name: string;
  income: number;
  expense: number;
}

export const Reports: React.FC<ReportsProps> = ({ transactions }) => {
  // 1. Calculate Expenses by Category
  const expensesByCategory = transactions
    .filter(t => t.type === 'EXPENSE')
    .reduce((acc, curr) => {
      acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
      return acc;
    }, {} as Record<string, number>);

  const categoryData = Object.entries(expensesByCategory)
    .map(([name, value]) => ({ name, value: value as number }))
    .sort((a, b) => b.value - a.value);

  // 2. Calculate Monthly Income vs Expense
  const monthlyDataMap = transactions.reduce((acc, curr) => {
    const date = new Date(curr.date);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (!acc[key]) acc[key] = { name: key, income: 0, expense: 0 };
    
    if (curr.type === 'INCOME') acc[key].income += curr.amount;
    if (curr.type === 'EXPENSE') acc[key].expense += curr.amount;
    
    return acc;
  }, {} as Record<string, MonthlyData>);

  const monthlyData = (Object.values(monthlyDataMap) as MonthlyData[])
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(-6); // Last 6 months

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">財務報表分析</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Pie Chart */}
        <Card className="h-[400px]">
          <CardHeader title="支出分類統計" subtitle="總體消費分佈" />
          <CardContent className="h-[320px]">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
               <div className="flex h-full items-center justify-center text-gray-400">尚無支出資料</div>
            )}
          </CardContent>
        </Card>

        {/* Monthly Bar Chart */}
        <Card className="h-[400px]">
          <CardHeader title="收支趨勢" subtitle="近六個月收支狀況" />
          <CardContent className="h-[320px]">
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <RechartsTooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
                  <Legend />
                  <Bar dataKey="income" name="收入" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="支出" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
             ) : (
                <div className="flex h-full items-center justify-center text-gray-400">尚無交易資料</div>
             )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};