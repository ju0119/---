import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDocs, 
  query, 
  where,
  addDoc
} from "firebase/firestore";
import { db } from "../firebaseConfig";
import { BankAccount, Transaction, StockHolding } from "../types";
import { MOCK_ACCOUNTS, MOCK_TRANSACTIONS, MOCK_STOCKS } from "../constants";

// Helper to get collection ref based on user ID
const getUserCollection = (uid: string, subCollection: string) => {
  return collection(db, "users", uid, subCollection);
};

// --- Accounts ---
export const fetchAccounts = async (uid: string): Promise<BankAccount[]> => {
  const q = query(getUserCollection(uid, "accounts"));
  const querySnapshot = await getDocs(q);
  const data: BankAccount[] = [];
  querySnapshot.forEach((doc) => {
    data.push({ id: doc.id, ...doc.data() } as BankAccount);
  });
  return data;
};

export const addAccount = async (uid: string, account: BankAccount) => {
  // Use custom ID if provided, otherwise let Firestore generate
  if (account.id) {
    await setDoc(doc(db, "users", uid, "accounts", account.id), account);
  } else {
    await addDoc(getUserCollection(uid, "accounts"), account);
  }
};

export const updateAccount = async (uid: string, account: BankAccount) => {
  await setDoc(doc(db, "users", uid, "accounts", account.id), account, { merge: true });
};

export const deleteAccount = async (uid: string, accountId: string) => {
  await deleteDoc(doc(db, "users", uid, "accounts", accountId));
};

// --- Transactions ---
export const fetchTransactions = async (uid: string): Promise<Transaction[]> => {
  const q = query(getUserCollection(uid, "transactions"));
  const querySnapshot = await getDocs(q);
  const data: Transaction[] = [];
  querySnapshot.forEach((doc) => {
    data.push({ id: doc.id, ...doc.data() } as Transaction);
  });
  return data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};

export const addTransaction = async (uid: string, transaction: Transaction) => {
  const docRef = doc(getUserCollection(uid, "transactions")); // Generate ID
  const payload = { ...transaction, id: docRef.id };
  await setDoc(docRef, payload);
  return payload;
};

export const deleteTransaction = async (uid: string, txId: string) => {
  await deleteDoc(doc(db, "users", uid, "transactions", txId));
};

// --- Stocks ---
export const fetchStocks = async (uid: string): Promise<StockHolding[]> => {
  const q = query(getUserCollection(uid, "stocks"));
  const querySnapshot = await getDocs(q);
  const data: StockHolding[] = [];
  querySnapshot.forEach((doc) => {
    data.push({ id: doc.id, ...doc.data() } as StockHolding);
  });
  return data;
};

export const addStock = async (uid: string, stock: StockHolding) => {
  const docRef = doc(getUserCollection(uid, "stocks"));
  const payload = { ...stock, id: docRef.id };
  await setDoc(docRef, payload);
  return payload;
};

export const updateStock = async (uid: string, stock: StockHolding) => {
  await setDoc(doc(db, "users", uid, "stocks", stock.id), stock, { merge: true });
};

export const deleteStock = async (uid: string, stockId: string) => {
  await deleteDoc(doc(db, "users", uid, "stocks", stockId));
};

// --- Init Data for New User ---
export const initializeUserData = async (uid: string) => {
  // Check if data exists, if not add mocks
  const accounts = await fetchAccounts(uid);
  if (accounts.length === 0) {
    await Promise.all(MOCK_ACCOUNTS.map(acc => addAccount(uid, acc)));
    await Promise.all(MOCK_TRANSACTIONS.map(tx => addTransaction(uid, tx)));
    await Promise.all(MOCK_STOCKS.map(stk => addStock(uid, stk)));
  }
};