import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Accounts } from './pages/Accounts';
import { Transactions } from './pages/Transactions';
import { Stocks } from './pages/Stocks';
import { Reports } from './pages/Reports';
import { User, BankAccount, Transaction, StockHolding } from './types';
import { TrendingUp, Loader2 } from 'lucide-react';

// Firebase Imports
import { auth } from './firebaseConfig';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { fetchAccounts, fetchTransactions, fetchStocks, initializeUserData } from './services/db';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [page, setPage] = useState<'dashboard' | 'accounts' | 'transactions' | 'stocks' | 'reports'>('dashboard');

  // Application Data
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [stocks, setStocks] = useState<StockHolding[]>([]);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          id: firebaseUser.uid,
          email: firebaseUser.email || '',
          username: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User'
        });
        await loadUserData(firebaseUser.uid);
      } else {
        setUser(null);
        setAccounts([]);
        setTransactions([]);
        setStocks([]);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const loadUserData = async (uid: string) => {
    setDataLoading(true);
    try {
      // Parallel fetch for performance
      const [accs, txs, stks] = await Promise.all([
        fetchAccounts(uid),
        fetchTransactions(uid),
        fetchStocks(uid)
      ]);
      setAccounts(accs);
      setTransactions(txs);
      setStocks(stks);
    } catch (e) {
      console.error("Error loading data", e);
    } finally {
      setDataLoading(false);
    }
  };

  // Auth Logic
  const [isLogin, setIsLogin] = useState(true);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, authEmail, authPassword);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, authEmail, authPassword);
        // Initialize mock data for new users
        if (cred.user) {
          await initializeUserData(cred.user.uid);
          await loadUserData(cred.user.uid);
        }
      }
    } catch (err: any) {
      console.error(err);
      setAuthError(err.message || "驗證失敗，請檢查 Email 或密碼");
    }
  };

  const handleLogout = () => {
    signOut(auth);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
              <TrendingUp className="h-8 w-8 text-blue-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">富足人生</h1>
            <p className="text-gray-500 mt-2">個人化財務管理系統</p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                required
                type="email"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                value={authEmail}
                onChange={e => setAuthEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">密碼</label>
              <input
                required
                type="password"
                minLength={6}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                value={authPassword}
                onChange={e => setAuthPassword(e.target.value)}
              />
            </div>
            
            {authError && <div className="text-red-500 text-sm">{authError}</div>}

            <button
              type="submit"
              className="w-full bg-blue-600 text-white font-medium py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              {isLogin ? '登入' : '註冊'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-gray-500">
            {isLogin ? '還沒有帳號？' : '已經有帳號？'}
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="ml-1 text-blue-600 hover:underline font-medium"
            >
              {isLogin ? '立即註冊' : '登入'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (dataLoading) {
    return (
      <Layout user={user} currentPage={page} onNavigate={setPage} onLogout={handleLogout}>
         <div className="h-[80vh] flex flex-col items-center justify-center text-gray-500 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <p>正在同步雲端資料...</p>
         </div>
      </Layout>
    );
  }

  return (
    <Layout
      user={user}
      currentPage={page}
      onNavigate={setPage}
      onLogout={handleLogout}
    >
      {page === 'dashboard' && (
        <Dashboard accounts={accounts} transactions={transactions} stocks={stocks} />
      )}
      {page === 'accounts' && (
        <Accounts accounts={accounts} setAccounts={setAccounts} userId={user.id} />
      )}
      {page === 'transactions' && (
        <Transactions 
          accounts={accounts} 
          transactions={transactions} 
          setTransactions={setTransactions} 
          setAccounts={setAccounts} 
          userId={user.id}
        />
      )}
      {page === 'stocks' && (
        <Stocks stocks={stocks} setStocks={setStocks} userId={user.id} />
      )}
      {page === 'reports' && (
        <Reports transactions={transactions} />
      )}
    </Layout>
  );
};

export default App;