import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Transaction, TransactionType, TRANSLATIONS, PUBLIC_USER_ID } from '../types';
import { Trash2, Search, Edit2, TrendingUp, Download, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import TransactionEditModal from './TransactionEditModal';

interface Props {
  lang: 'en' | 'bn';
  currency: string;
  exchangeRate: number;
}

export default function TransactionList({ lang, currency, exchangeRate }: Props) {
  const t = TRANSLATIONS[lang];
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    const q = query(
      collection(db, 'transactions'),
      where('userId', '==', PUBLIC_USER_ID),
      orderBy('date', 'desc'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Transaction[];
      setTransactions(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredTransactions = transactions.filter(tr => {
    const matchesSearch = (tr.note || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (tr.category || '').toLowerCase().includes(searchTerm.toLowerCase());
    
    let matchesDate = true;
    if (startDate) {
      matchesDate = matchesDate && tr.date >= startDate;
    }
    if (endDate) {
      matchesDate = matchesDate && tr.date <= endDate;
    }
    
    return matchesSearch && matchesDate;
  });

  const incomeItems = filteredTransactions.filter(tr => tr.type === TransactionType.INCOME);
  const expenseItems = filteredTransactions.filter(tr => tr.type === TransactionType.EXPENSE);

  const exportToCSV = () => {
    if (filteredTransactions.length === 0) return;

    const headers = ['Date', 'Type', 'Category', 'Amount', 'Note'];
    
    // Helper to escape CSV values
    const escapeCSV = (val: any) => {
      const stringVal = String(val);
      if (stringVal.includes(',') || stringVal.includes('"') || stringVal.includes('\n')) {
        return `"${stringVal.replace(/"/g, '""')}"`;
      }
      return stringVal;
    };

    const rows = filteredTransactions.map(tr => [
      escapeCSV(tr.date),
      escapeCSV(tr.type.toUpperCase()),
      escapeCSV(tr.category),
      escapeCSV((tr.amount / exchangeRate).toFixed(2)),
      escapeCSV(tr.note || '')
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(e => e.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `transactions_export_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Delete this entry?')) {
      try {
        await deleteDoc(doc(db, 'transactions', id));
      } catch (error) {
        console.error('Error deleting transaction: ', error);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
      </div>
    );
  }

  return (
    <div id="transaction-list-container" className="glass p-5 md:p-6 border border-soft rounded-[32px] space-y-6 shadow-2xl">
      {/* Header & Export */}
      <div className="flex justify-between items-center px-1">
        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30">
          History Log
        </label>
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={exportToCSV}
          className="flex items-center gap-2 text-[8px] font-black uppercase tracking-widest text-brand hover:text-brand-light transition-colors bg-brand/10 px-3 py-1.5 rounded-xl border border-brand/20 shadow-[0_5px_15px_rgba(124,58,237,0.1)]"
        >
          <Download className="w-3 h-3" />
          {t.export}
        </motion.button>
      </div>

      {/* Search & Filters */}
      <div className="space-y-4">
        <div className="relative group/search">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="w-3.5 h-3.5 text-white/20 group-focus-within/search:text-brand transition-colors" />
          </div>
          <input 
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t.search}
            className="w-full bg-[#081e22]/50 border border-white/5 rounded-2xl py-3.5 pl-11 pr-11 text-[11px] font-medium outline-none focus:border-brand/40 focus:bg-[#081e22]/80 transition-all placeholder:text-white/10 tracking-wide text-white/80"
          />
          <AnimatePresence>
            {searchTerm && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 hover:bg-white/5 rounded-xl text-white/20 hover:text-white/60 transition-all"
              >
                <X className="w-3.5 h-3.5" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1 grid grid-cols-2 gap-2">
            <div className="relative">
              <input 
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-white/2 border border-white/5 rounded-xl py-2 px-3 text-[9px] font-black uppercase tracking-widest outline-none focus:border-brand/40 transition-all text-white/40 group-hover:text-white/60"
              />
            </div>
            <div className="relative">
              <input 
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-white/2 border border-white/5 rounded-xl py-2 px-3 text-[9px] font-black uppercase tracking-widest outline-none focus:border-brand/40 transition-all text-white/40 group-hover:text-white/60"
              />
            </div>
          </div>
          
          {(startDate || endDate || searchTerm) && (
            <motion.button
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              onClick={() => { setStartDate(''); setEndDate(''); setSearchTerm(''); }}
              className="p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-500 hover:bg-rose-500/20 transition-all"
              title="Clear All"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </motion.button>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <ListSection 
          items={filteredTransactions} 
          onDelete={handleDelete} 
          onEdit={(tr) => setEditingTransaction(tr)}
          lang={lang} 
          currency={currency} 
          exchangeRate={exchangeRate} 
        />
      </div>

      {editingTransaction && (
        <TransactionEditModal
          isOpen={true}
          onClose={() => setEditingTransaction(null)}
          transaction={editingTransaction}
          lang={lang}
          currency={currency}
          exchangeRate={exchangeRate}
        />
      )}
    </div>
  );
}

function ListSection({ 
  items, 
  onDelete, 
  onEdit,
  lang, 
  currency, 
  exchangeRate 
}: { 
  items: Transaction[], 
  onDelete: (id: string) => void, 
  onEdit: (tr: Transaction) => void,
  lang: string, 
  currency: string, 
  exchangeRate: number 
}) {
  const t = TRANSLATIONS[lang as 'en' | 'bn'];
  return (
    <AnimatePresence mode="popLayout">
      {items.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-12 glass border border-white/10 rounded-[32px] bg-[#081e22]/30"
        >
          <p className="text-white/10 font-black uppercase tracking-[0.2em] text-[9px]">{t.noData}</p>
        </motion.div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, x: idx % 2 === 0 ? -20 : 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: idx * 0.03, type: 'spring', damping: 25 }}
                className="group relative overflow-hidden glass bg-white/[0.03] p-4 rounded-[28px] border border-white/[0.05] flex items-center justify-between hover:bg-white/[0.08] hover:border-white/10 transition-all shadow-xl"
              >
                {/* Visual indicator for transaction type */}
                <div className={cn(
                  "absolute left-0 top-0 bottom-0 w-1 opacity-20",
                  item.type === TransactionType.INCOME ? "bg-accent" : "bg-rose-500"
                )} />
                
                <div className="flex items-center gap-4 relative z-10">
                  <div className={cn(
                    "w-11 h-11 rounded-2xl flex items-center justify-center border border-white/5 shadow-inner",
                    item.type === TransactionType.INCOME 
                      ? "bg-accent/10 text-accent" 
                      : "bg-rose-500/10 text-rose-400"
                  )}>
                    {item.type === TransactionType.INCOME ? <TrendingUp className="w-5 h-5" /> : <TrendingUp className="w-5 h-5 rotate-180" />}
                  </div>
                  <div className="flex flex-col">
                    <h3 className="font-bold text-[13px] tracking-tight text-white/90 group-hover:text-white transition-colors">{item.category}</h3>
                    <div className="flex items-center gap-2 mt-0.5">
                       <span className="text-[8px] font-black uppercase tracking-widest text-white/15 group-hover:text-white/30">
                        {format(new Date(item.date), 'dd MMM yyyy')}
                      </span>
                      {item.note && (
                        <>
                          <div className="w-0.5 h-0.5 rounded-full bg-white/10" />
                          <p className="text-[9px] text-white/25 truncate max-w-[100px] italic font-medium">{item.note}</p>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 relative z-10 pl-2">
                  <div className="text-right">
                    <div className={cn(
                      "font-black text-[15px] font-display tracking-tightest leading-none",
                      item.type === TransactionType.INCOME 
                        ? "text-accent" 
                        : "text-rose-400"
                    )}>
                      {item.type === TransactionType.INCOME ? '+' : '-'}{currency}{(item.amount / exchangeRate).toLocaleString()}
                    </div>
                    {exchangeRate !== 1 && (
                      <div className="text-[7px] font-black opacity-10 mt-0.5">৳{(item.amount).toLocaleString()}</div>
                    )}
                  </div>
                  
                  <motion.button
                    whileTap={{ scale: 0.85 }}
                    onClick={() => onEdit(item)}
                    className="p-2 text-white/5 hover:text-brand hover:bg-brand/10 rounded-xl transition-all"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </motion.button>
                </div>
              </motion.div>
          ))}
        </div>
      )}
    </AnimatePresence>
  );
}

