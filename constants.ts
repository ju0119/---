import { BankAccount, Transaction, TransactionType, StockHolding } from './types';

export const EXPENSE_CATEGORIES = [
  '飲食', '交通', '居住', '娛樂', '醫療', '教育', '購物', '保險', '其他'
];

export const INCOME_CATEGORIES = [
  '薪資', '獎金', '投資收益', '兼職', '禮金', '其他'
];

export const MOCK_ACCOUNTS: BankAccount[] = [
  { id: '1', name: '中國信託', balance: 150000, currency: 'TWD', color: 'bg-green-500' },
  { id: '2', name: '台新 Richart', balance: 45000, currency: 'TWD', color: 'bg-red-500' },
  { id: '3', name: 'Firstrade', balance: 12000, currency: 'USD', color: 'bg-blue-500' },
];

export const MOCK_TRANSACTIONS: Transaction[] = [
  { id: '1', accountId: '1', date: new Date().toISOString(), amount: 50000, type: TransactionType.INCOME, category: '薪資', note: '十月薪資' },
  { id: '2', accountId: '2', date: new Date().toISOString(), amount: 120, type: TransactionType.EXPENSE, category: '飲食', note: '午餐' },
  { id: '3', accountId: '1', date: new Date(Date.now() - 86400000).toISOString(), amount: 1280, type: TransactionType.EXPENSE, category: '交通', note: '高鐵票' },
  { id: '4', accountId: '2', date: new Date(Date.now() - 172800000).toISOString(), amount: 3000, type: TransactionType.EXPENSE, category: '娛樂', note: '週末聚餐' },
];

export const MOCK_STOCKS: StockHolding[] = [
  { id: '1', symbol: '2330.TW', name: '台積電', shares: 1000, averageCost: 550, currentPrice: 1000, currency: 'TWD', lastUpdated: new Date().toISOString() },
  { id: '2', symbol: 'AAPL', name: 'Apple Inc.', shares: 50, averageCost: 150, currentPrice: 220, currency: 'USD', lastUpdated: new Date().toISOString() },
  { id: '3', symbol: '0050.TW', name: '元大台灣50', shares: 2000, averageCost: 120, currentPrice: 180, currency: 'TWD', lastUpdated: new Date().toISOString() },
];
