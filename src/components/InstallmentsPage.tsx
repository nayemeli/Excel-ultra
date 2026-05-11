import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, Repeat, Plus, Trash2, X, ChevronLeft, 
  ChevronRight, Calendar, CreditCard, CheckCircle2, 
  AlertCircle, TrendingDown, Clock, Search
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, addDoc, query, where, onSnapshot, 
  serverTimestamp, doc, updateDoc, deleteDoc, orderBy
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { TRANSLATIONS, PUBLIC_USER_ID } from '../types';
import { cn } from '../lib/utils';
import { format, parseISO, addMonths, subMonths, isAfter, isBefore, startOfMonth } from 'date-fns';

interface Installment {
  id: string;
  name: string;
  totalAmount: number;
  monthlyAmount: number;
  totalMonths: number;
  paidMonths: number;
  startDate: string;
  userId: string;
  status: 'active' | 'completed';
}

interface InstallmentPayment {
  id: string;
  installmentId: string;
  month: string; // YYYY-MM
  amount: number;
  userId: string;
  date: string;
}

interface InstallmentsPageProps {
  lang: 'en' | 'bn';
  onBack: () => void;
}

export default function InstallmentsPage({ lang, onBack }: InstallmentsPageProps) {
  const t = TRANSLATIONS[lang];
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [payments, setPayments] = useState<InstallmentPayment[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedInst, setSelectedInst] = useState<Installment | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [total, setTotal] = useState('');
  const [monthly, setMonthly] = useState('');
  const [duration, setDuration] = useState('');
  const [start, setStart] = useState(format(new Date(), 'yyyy-MM-dd'));

  useEffect(() => {
    const q = query(collection(db, 'installments'), where('userId', '==', PUBLIC_USER_ID));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setInstallments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Installment)));
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'installment_payments'), where('userId', '==', PUBLIC_USER_ID));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setPayments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InstallmentPayment)));
    });
    return unsubscribe;
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !total || !monthly) return;
    try {
      await addDoc(collection(db, 'installments'), {
        name,
        totalAmount: Number(total),
        monthlyAmount: Number(monthly),
        totalMonths: Number(duration),
        paidMonths: 0,
        startDate: start,
        userId: PUBLIC_USER_ID,
        status: 'active',
        createdAt: serverTimestamp()
      });
      setShowAddForm(false);
      setName(''); setTotal(''); setMonthly(''); setDuration('');
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'installments');
    }
  };

  if (selectedInst) {
    return (
      <InstallmentDetail 
        installment={selectedInst} 
        payments={payments.filter(p => p.installmentId === selectedInst.id)}
        onBack={() => setSelectedInst(null)}
        lang={lang}
      />
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6 pb-32"
    >
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-4">
          <motion.button 
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onBack} 
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-white/60" />
          </motion.button>
          <div className="flex items-center gap-2.5">
            <div className="w-1.5 h-6 bg-purple-500 rounded-full shadow-[0_0_20px_rgba(168,85,247,0.4)]" />
            <h2 className="text-2xl font-black font-display tracking-tight text-white/90">{t.installments}</h2>
          </div>
        </div>
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowAddForm(!showAddForm)}
          className="p-3 bg-purple-500/20 rounded-2xl text-purple-400 border border-purple-500/20 hover:bg-purple-500/30 transition-all shadow-lg"
        >
          <Plus className="w-5 h-5" />
        </motion.button>
      </div>

      <AnimatePresence>
        {showAddForm && (
          <motion.form 
            initial={{ height: 0, opacity: 0, y: -20 }}
            animate={{ height: 'auto', opacity: 1, y: 0 }}
            exit={{ height: 0, opacity: 0, y: -20 }}
            onSubmit={handleAdd}
            className="glass bg-white/5 border border-white/10 rounded-[32px] p-6 space-y-4 overflow-hidden relative shadow-2xl"
          >
            <h3 className="text-[10px] font-black uppercase tracking-widest text-white/30">New Financing Plan</h3>
            <div className="grid gap-3">
              <input type="text" placeholder="Item/Plan Name" value={name} onChange={e => setName(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm outline-none focus:border-purple-500/40" />
              <div className="grid grid-cols-2 gap-3">
                <input type="number" placeholder="Total (৳)" value={total} onChange={e => setTotal(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm outline-none focus:border-purple-500/40" />
                <input type="number" placeholder="Monthly (৳)" value={monthly} onChange={e => setMonthly(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm outline-none focus:border-purple-500/40" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input type="number" placeholder="Duration (Months)" value={duration} onChange={e => setDuration(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm outline-none focus:border-purple-500/40" />
                <input type="date" value={start} onChange={e => setStart(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm outline-none focus:border-purple-500/40 text-white/50" />
              </div>
            </div>
            <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} className="w-full py-4 bg-purple-600 text-white font-black uppercase tracking-widest rounded-2xl shadow-lg shadow-purple-600/20">
              Launch Plan
            </motion.button>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 gap-4">
        {installments.map((inst, idx) => {
          const instPayments = payments.filter(p => p.installmentId === inst.id);
          const progress = (instPayments.length / inst.totalMonths) * 100;
          const remaining = inst.totalAmount - instPayments.reduce((sum, p) => sum + p.amount, 0);

          return (
            <motion.div 
              key={inst.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              onClick={() => setSelectedInst(inst)}
              className="glass bg-white/5 border border-white/10 rounded-[32px] p-6 cursor-pointer group hover:bg-white/10 hover:border-purple-500/30 transition-all duration-300 relative overflow-hidden shadow-xl"
            >
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <Repeat className="w-12 h-12 text-purple-400 rotate-12" />
              </div>
              
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h4 className="font-bold text-lg leading-tight group-hover:text-white transition-colors">{inst.name}</h4>
                  <p className="text-[10px] uppercase font-black tracking-widest text-white/20 mt-1">Monthly: ৳{inst.monthlyAmount}</p>
                </div>
                <div className="text-right">
                  <div className="text-xl font-black tracking-tighter text-purple-400">৳{remaining.toLocaleString()}</div>
                  <div className="text-[8px] uppercase font-black tracking-widest text-white/15">Remaining</div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-[8px] font-black uppercase tracking-widest">
                  <span className="text-white/30">Progression</span>
                  <span className="text-purple-400">{instPayments.length} of {inst.totalMonths} Months</span>
                </div>
                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    className="h-full bg-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.5)]"
                  />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}

function InstallmentDetail({ installment, payments, onBack, lang }: { installment: Installment, payments: InstallmentPayment[], onBack: () => void, lang: string }) {
  const [loading, setLoading] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date());

  const currentMonth = format(selectedMonth, 'yyyy-MM');
  const monthPayment = payments.find(p => p.month === currentMonth);

  const handlePay = async () => {
    setLoading(true);
    try {
      await addDoc(collection(db, 'installment_payments'), {
        installmentId: installment.id,
        month: currentMonth,
        amount: installment.monthlyAmount,
        date: format(new Date(), 'yyyy-MM-dd'),
        userId: PUBLIC_USER_ID,
        createdAt: serverTimestamp()
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'installment_payments');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6 pb-32">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-4">
          <motion.button whileTap={{ scale: 0.9 }} onClick={onBack} className="p-2 hover:bg-white/10 rounded-full">
            <ArrowLeft className="w-6 h-6 text-white/60" />
          </motion.button>
          <div>
            <h2 className="text-xl font-bold tracking-tight">{installment.name}</h2>
            <p className="text-[10px] uppercase font-black tracking-widest text-white/20">Total: ৳{installment.totalAmount.toLocaleString()}</p>
          </div>
        </div>
        <motion.button whileTap={{ scale: 0.9 }} onClick={async () => {
          if (confirm('Delete this plan?')) {
            await deleteDoc(doc(db, 'installments', installment.id));
            onBack();
          }
        }} className="p-3 text-white/10"><Trash2 className="w-5 h-5" /></motion.button>
      </div>

      <div className="glass bg-white/5 border border-white/10 rounded-[32px] p-6 flex items-center justify-between">
        <button onClick={() => setSelectedMonth(subMonths(selectedMonth, 1))} className="p-2"><ChevronLeft /></button>
        <div className="text-center">
          <div className="font-bold">{format(selectedMonth, 'MMMM yyyy')}</div>
          <div className={cn("text-[9px] font-black uppercase tracking-widest mt-1", monthPayment ? "text-purple-400" : "text-amber-500")}>
            {monthPayment ? 'Settled' : 'Dues Pending'}
          </div>
        </div>
        <button onClick={() => setSelectedMonth(addMonths(selectedMonth, 1))} className="p-2"><ChevronRight /></button>
      </div>

      {!monthPayment ? (
        <motion.button whileTap={{ scale: 0.98 }} onClick={handlePay} disabled={loading} className="w-full py-6 bg-purple-600 text-white font-black uppercase tracking-widest rounded-[32px] shadow-2xl shadow-purple-600/20 flex flex-col items-center gap-1">
          <CreditCard className="w-5 h-5" />
          <span>Pay ৳{installment.monthlyAmount}</span>
        </motion.button>
      ) : (
        <div className="glass bg-purple-500/10 border border-purple-500/20 rounded-[32px] p-8 flex flex-col items-center gap-4 text-center">
          <CheckCircle2 className="w-12 h-12 text-purple-400" />
          <div className="text-lg font-bold">৳{monthPayment.amount} Paid</div>
        </div>
      )}

      <section className="space-y-3">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-white/20 ml-2">Recent Settlements</h3>
        <div className="space-y-2">
          {payments.slice().reverse().map(p => (
            <div key={p.id} className="glass bg-white/2 border border-white/5 rounded-2xl p-4 flex justify-between items-center">
              <div>
                <div className="text-xs font-bold">{format(parseISO(p.month + '-01'), 'MMMM yyyy')}</div>
                <div className="text-[8px] uppercase font-black text-white/10">{p.date}</div>
              </div>
              <div className="text-purple-400 font-bold">৳{p.amount}</div>
            </div>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
