export interface User {
  id: string;
  username: string;
  email: string;
}

export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE',
  TRANSFER = 'TRANSFER',
}

export interface BankAccount {
  id: string;
  name: string;
  balance: number;
  currency: string;
  color: string;
}

export interface Transaction {
  id: string;
  accountId: string;
  date: string; // ISO Date string
  amount: number;
  type: TransactionType;
  category: string;
  note: string;
}

export interface StockHolding {
  id: string;
  symbol: string; // e.g., 2330.TW, AAPL
  name: string;
  shares: number;
  averageCost: number;
  currentPrice?: number;
  currency: string;
  lastUpdated?: string;
}

export interface AppState {
  user: User | null;
  accounts: BankAccount[];
  transactions: Transaction[];
  stocks: StockHolding[];
}
