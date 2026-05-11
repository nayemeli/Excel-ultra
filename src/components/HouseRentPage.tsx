import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, UserPlus, Home, Calendar as CalendarIcon, 
  DollarSign, CheckCircle2, History, Plus, Trash2, 
  X, ChevronLeft, ChevronRight, Save, User, Key, ChevronDown,
  CreditCard, AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, addDoc, query, where, onSnapshot, 
  serverTimestamp, doc, updateDoc, deleteDoc, orderBy, 
  getDocs
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { TRANSLATIONS, PUBLIC_USER_ID } from '../types';
import { cn } from '../lib/utils';
import { 
  format, parseISO, startOfMonth, endOfMonth, 
  eachDayOfInterval, isSameDay, addMonths, subMonths,
  getDay, isToday, startOfDay, startOfWeek, startOfYear,
  isAfter, subDays, subYears
} from 'date-fns';

interface Tenant {
  id: string;
  name: string;
  rentAmount: number;
  roomNo: string;
  userId: string;
  joinedDate: string;
}

interface RentRecord {
  id: string;
  tenantId: string;
  month: string; // format: YYYY-MM
  amountPaid: number;
  status: 'paid' | 'partial' | 'pending';
  date: string; // payment date
  note: string;
  userId: string;
  updatedAt: any;
}

interface HouseRentPageProps {
  lang: 'en' | 'bn';
  onBack: () => void;
}

export default function HouseRentPage({ lang, onBack }: HouseRentPageProps) {
  const t = TRANSLATIONS[lang];
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [records, setRecords] = useState<RentRecord[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showingGlobalHistory, setShowingGlobalHistory] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  
  // Form states
  const [newName, setNewName] = useState('');
  const [newRoom, setNewRoom] = useState('');
  const [newRent, setNewRent] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'tenants'), where('userId', '==', PUBLIC_USER_ID));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setTenants(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Tenant)));
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'rent_records'), where('userId', '==', PUBLIC_USER_ID));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setRecords(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as RentRecord)));
    });
    return unsubscribe;
  }, []);

  const handleAddTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newRent) return;
    try {
      await addDoc(collection(db, 'tenants'), {
        name: newName,
        roomNo: newRoom,
        rentAmount: Number(newRent),
        userId: PUBLIC_USER_ID,
        joinedDate: format(new Date(), 'yyyy-MM-dd'),
        createdAt: serverTimestamp()
      });
      setNewName('');
      setNewRoom('');
      setNewRent('');
      setShowAddForm(false);
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'tenants');
    }
  };

  if (selectedTenant) {
    return (
      <TenantDetail 
        tenant={selectedTenant}
        records={records.filter(r => r.tenantId === selectedTenant.id)}
        onBack={() => setSelectedTenant(null)}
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
            <div className="w-1.5 h-6 bg-brand rounded-full shadow-[0_0_20px_rgba(14,165,233,0.4)]" />
            <h2 className="text-2xl font-black font-display tracking-tight text-white/90">{t.houseRent} (Vara)</h2>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <motion.button 
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowingGlobalHistory(true)}
            className="p-3 bg-white/5 rounded-2xl text-white/40 border border-white/10 hover:bg-white/10 transition-all"
          >
            <History className="w-5 h-5" />
          </motion.button>
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowAddForm(!showAddForm)}
            className="p-3 bg-brand/20 rounded-2xl text-brand border border-brand/20 hover:bg-brand/30 transition-all shadow-lg"
          >
            <UserPlus className="w-5 h-5" />
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {showAddForm && (
          <motion.form 
            initial={{ height: 0, opacity: 0, y: -20 }}
            animate={{ height: 'auto', opacity: 1, y: 0 }}
            exit={{ height: 0, opacity: 0, y: -20 }}
            onSubmit={handleAddTenant}
            className="glass bg-white/5 border border-white/10 rounded-[32px] p-6 space-y-4 overflow-hidden relative shadow-2xl"
          >
            <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-brand/20 to-transparent" />
            <h3 className="text-[10px] font-black uppercase tracking-widest text-white/30">Add New Tenant</h3>
            <div className="grid gap-3">
              <input 
                type="text" 
                placeholder="Tenant Name" 
                value={newName}
                onChange={e => setNewName(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm focus:outline-none focus:border-brand/40 transition-colors"
              />
              <div className="grid grid-cols-2 gap-3">
                <input 
                  type="text" 
                  placeholder="Room/Flat No" 
                  value={newRoom}
                  onChange={e => setNewRoom(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm focus:outline-none focus:border-brand/40"
                />
                <input 
                  type="number" 
                  placeholder="Monthly Rent" 
                  value={newRent}
                  onChange={e => setNewRent(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm focus:outline-none focus:border-brand/40"
                />
              </div>
            </div>
            <motion.button 
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-4 bg-brand text-white font-black uppercase tracking-widest rounded-2xl shadow-lg shadow-brand/20"
            >
              Add Tenant
            </motion.button>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-2 gap-3">
        {tenants.map((tenant, idx) => {
          const tenantRecords = records.filter(r => r.tenantId === tenant.id);
          const currentMonth = format(new Date(), 'yyyy-MM');
          const isPaid = tenantRecords.some(r => r.month === currentMonth && r.status === 'paid');

          return (
            <motion.div 
              key={tenant.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              onClick={() => setSelectedTenant(tenant)}
              className="glass bg-white/5 border border-white/10 rounded-[28px] p-4 flex flex-col items-center text-center cursor-pointer group hover:bg-white/10 hover:border-brand/30 transition-all duration-300 relative overflow-hidden"
            >
              <div className={cn(
                "w-full h-1 absolute top-0 left-0",
                isPaid ? "bg-brand" : "bg-rose-500"
              )} />
              
              <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center mb-3 group-hover:bg-brand/10 transition-colors">
                <Home className="w-6 h-6 text-white/40 group-hover:text-brand transition-colors" />
              </div>

              <div className="space-y-1 mb-2">
                <h4 className="font-bold text-sm leading-tight transition-colors group-hover:text-white truncate max-w-[120px]">{tenant.name}</h4>
                <p className="text-[8px] uppercase font-black tracking-widest text-white/20">Room: {tenant.roomNo}</p>
              </div>

              <div className={cn(
                "px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest",
                isPaid ? "bg-brand/10 text-brand" : "bg-rose-500/10 text-rose-500"
              )}>
                {isPaid ? 'Paid' : '৳' + tenant.rentAmount}
              </div>
            </motion.div>
          );
        })}
      </div>

      <AnimatePresence>
        {showingGlobalHistory && (
          <HistoryModal 
            records={records} 
            tenants={tenants}
            onClose={() => setShowingGlobalHistory(false)} 
            lang={lang} 
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function HistoryModal({ records, tenants, onClose, lang }: { records: RentRecord[], tenants: Tenant[], onClose: () => void, lang: string }) {
  const t = TRANSLATIONS[lang as 'en' | 'bn'];
  const [filter, setFilter] = useState<'day' | 'week' | 'month' | 'year' | 'custom' | 'all'>('all');
  const [startDate, setStartDate] = useState(format(subDays(new Date(), 7), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  const filteredHistory = records
    .filter(record => {
      if (!record.date) return filter === 'all';
      const date = startOfDay(new Date(record.date));
      const now = startOfDay(new Date());

      if (filter === 'day') return isSameDay(date, now);
      if (filter === 'week') return isAfter(date, subDays(now, 7));
      if (filter === 'month') return isAfter(date, subDays(now, 30));
      if (filter === 'year') return isAfter(date, subYears(now, 1));
      if (filter === 'custom') {
        const s = startOfDay(new Date(startDate));
        const e = startOfDay(new Date(endDate));
        return (isAfter(date, s) || isSameDay(date, s)) && (isAfter(e, date) || isSameDay(date, e));
      }
      return true;
    })
    .sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());

  const total = filteredHistory.reduce((sum, r) => sum + (r.amountPaid || 0), 0);

  return (
    <motion.div
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="fixed inset-0 z-[100] bg-slate-950 flex flex-col pt-12"
    >
      <div className="absolute top-4 left-1/2 -translate-x-1/2 w-12 h-1 bg-white/20 rounded-full" />
      <div className="px-6 mb-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-black uppercase tracking-tight">{t.history} Report</h2>
          <button onClick={onClose} className="p-3 bg-white/5 rounded-full"><X className="w-5 h-5" /></button>
        </div>

        <div className="flex overflow-x-auto p-1 bg-white/5 rounded-2xl gap-1 no-scrollbar mb-4">
          {(['day', 'week', 'month', 'year', 'custom', 'all'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "whitespace-nowrap px-4 py-2 text-[8px] font-black uppercase tracking-widest rounded-xl transition-all",
                filter === f ? "bg-brand text-white shadow-lg shadow-brand/20" : "text-white/20 hover:text-white/40"
              )}
            >
              {f}
            </button>
          ))}
        </div>

        {filter === 'custom' && (
          <div className="grid grid-cols-2 gap-4 mb-4 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="space-y-1">
              <label className="text-[7px] font-black uppercase tracking-widest text-white/20 ml-1">From</label>
              <input 
                type="date" 
                value={startDate} 
                onChange={e => setStartDate(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs focus:outline-none focus:border-brand/40" 
              />
            </div>
            <div className="space-y-1">
              <label className="text-[7px] font-black uppercase tracking-widest text-white/20 ml-1">To</label>
              <input 
                type="date" 
                value={endDate} 
                onChange={e => setEndDate(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs focus:outline-none focus:border-brand/40" 
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-6 pb-48 space-y-2">
        {filteredHistory.map((record) => {
          const tenant = tenants.find(t => t.id === record.tenantId);
          return (
            <div key={record.id} className="glass bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                  <User className="w-5 h-5 text-brand" />
                </div>
                <div>
                  <div className="text-[9px] font-black uppercase text-brand tracking-widest">
                    {tenant?.name || 'Unknown Tenant'}
                  </div>
                  <div className="text-xs font-bold text-white">
                    {record.date ? format(new Date(record.date), 'MMM dd, yyyy') : record.month}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-black text-brand">৳{(record.amountPaid || 0).toLocaleString()}</div>
                <div className="text-[7px] font-black uppercase tracking-widest text-white/20">{tenant?.roomNo || 'N/A'}</div>
              </div>
            </div>
          );
        })}

        {filteredHistory.length === 0 && (
          <div className="py-20 text-center">
            <History className="w-12 h-12 text-white/5 mx-auto mb-4" />
            <p className="text-[10px] font-black uppercase tracking-widest text-white/10">No records found for this period</p>
          </div>
        )}
      </div>

      <div className="absolute bottom-0 inset-x-0 glass bg-slate-950 px-6 py-4 pb-8 border-t border-white/10 shadow-[0_-20px_40px_rgba(0,0,0,0.5)]">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <p className="text-[7px] font-black uppercase tracking-widest text-white/20">Report Total</p>
            <div className="text-2xl font-black text-white tracking-tighter shadow-brand/20">৳{total.toLocaleString()}</div>
          </div>
          <div className="text-right">
            <p className="text-[9px] font-black text-brand">{filteredHistory.length} Transactions</p>
            <p className="text-[6px] font-black uppercase tracking-widest text-white/10">Generated on {format(new Date(), 'dd/MM/yy')}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function TenantDetail({ tenant, records, onBack, lang }: { tenant: Tenant, records: RentRecord[], onBack: () => void, lang: string }) {
  const t = TRANSLATIONS[lang as 'en' | 'bn'];
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showingHistory, setShowingHistory] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'week' | 'month' | 'year'>('all');
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const stats = {
    totalPaid: records.reduce((sum, r) => sum + (r.amountPaid || 0), 0),
    count: records.length
  };

  const filteredHistory = records
    .filter(record => {
      if (!record.date) return true;
      const date = startOfDay(new Date(record.date));
      const now = startOfDay(new Date());
      if (historyFilter === 'day') return isSameDay(date, now);
      if (historyFilter === 'week') return isAfter(date, subDays(now, 7));
      if (historyFilter === 'month') return isAfter(date, subDays(now, 30));
      if (historyFilter === 'year') return isAfter(date, subYears(now, 1));
      return true;
    })
    .sort((a, b) => {
      const dateA = a.date || a.month + '-01';
      const dateB = b.date || b.month + '-01';
      return new Date(dateB).getTime() - new Date(dateA).getTime();
    });

  const historyStats = {
    paid: filteredHistory.reduce((sum, r) => sum + (r.amountPaid || 0), 0)
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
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
          <div>
            <h2 className="text-xl font-bold tracking-tight">{tenant.name}</h2>
            <div className="flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-brand" />
              <p className="text-[10px] uppercase font-black tracking-widest text-white/20">{tenant.roomNo} • ৳{tenant.rentAmount}/{t.month}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <motion.button 
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowingHistory(true)}
            className="p-3 bg-white/5 rounded-2xl text-white/40 border border-white/10 hover:bg-white/10 transition-all"
          >
            <History className="w-5 h-5" />
          </motion.button>
          <motion.button 
            whileHover={{ scale: 1.1, color: '#ef4444' }}
            whileTap={{ scale: 0.9 }}
            onClick={async () => {
              if (confirm(`Remove ${tenant.name}?`)) {
                await deleteDoc(doc(db, 'tenants', tenant.id));
                onBack();
              }
            }}
            className="p-3 text-white/10"
          >
            <Trash2 className="w-5 h-5" />
          </motion.button>
        </div>
      </div>

      {/* Calendar Section */}
      <HouseRentCalendar 
        currentMonth={currentMonth}
        setCurrentMonth={setCurrentMonth}
        records={records}
        onDateClick={(d) => {
          setSelectedDate(d);
          setShowPaymentModal(true);
        }}
        onSwipeDown={() => setShowingHistory(true)}
        rentAmount={tenant.rentAmount}
      />

      {/* Cash Flow Summary */}
      <div className="glass bg-white/5 border border-white/10 rounded-[32px] p-6 space-y-6 relative overflow-hidden group">
        <div className="grid grid-cols-2 gap-8 relative z-10">
          <div className="space-y-1">
            <p className="text-[9px] font-black uppercase tracking-widest text-white/20">Monthly Rent</p>
            <div className="text-2xl font-black font-display text-white/90">৳{tenant.rentAmount.toLocaleString()}</div>
          </div>
          <div className="space-y-1 text-right">
            <p className="text-[9px] font-black uppercase tracking-widest text-white/20">Total Paid</p>
            <div className="text-2xl font-black font-display text-brand">৳{stats.totalPaid.toLocaleString()}</div>
          </div>
        </div>
        <div className="space-y-3 relative z-10">
          <div className="flex justify-between text-[7px] font-black uppercase tracking-[0.2em] text-white/10 px-1">
            <span>Room {tenant.roomNo}</span>
            <span>Record Count: {stats.count}</span>
          </div>
          <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-brand/30 w-full" />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showPaymentModal && selectedDate && (
          <RentPaymentModal 
            tenant={tenant}
            month={format(selectedDate, 'yyyy-MM')}
            date={format(selectedDate, 'yyyy-MM-dd')}
            existingRecord={records.find(r => r.date === format(selectedDate, 'yyyy-MM-dd'))}
            onClose={() => {
              setShowPaymentModal(false);
              setSelectedDate(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* History Slide-up Modal */}
      <AnimatePresence>
        {showingHistory && (
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-50 bg-slate-950 flex flex-col pt-12"
          >
            <div className="absolute top-4 left-1/2 -translate-x-1/2 w-12 h-1 bg-white/20 rounded-full" />
            <div className="px-6 mb-4">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-black uppercase tracking-tight">{t.history}</h2>
                <button 
                  onClick={() => setShowingHistory(false)}
                  className="p-3 bg-white/5 rounded-full"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex p-1 bg-white/5 rounded-2xl gap-1">
                {(['day', 'week', 'month', 'year', 'all'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setHistoryFilter(filter)}
                    className={cn(
                      "flex-1 py-2 text-[8px] font-black uppercase tracking-widest rounded-xl transition-all",
                      historyFilter === filter ? "bg-brand text-white shadow-lg shadow-brand/20" : "text-white/20 hover:text-white/40"
                    )}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 pb-48 space-y-2">
              {filteredHistory.map((record) => (
                <div
                  key={record.id}
                  onClick={() => {
                    setSelectedDate(new Date(record.date || record.month + '-01'));
                    setShowPaymentModal(true);
                  }}
                  className="glass bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center justify-between active:scale-95 transition-transform"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                      <CreditCard className="w-5 h-5 text-brand" />
                    </div>
                    <div>
                      <div className="text-[10px] font-black uppercase text-white/20 tracking-widest">
                        {record.month}
                      </div>
                      <div className="text-sm font-bold text-white">
                        {record.date ? format(new Date(record.date), 'MMM dd, yyyy') : 'No Date'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-black text-brand">৳{(record.amountPaid || 0).toLocaleString()}</div>
                    <div className="text-[7px] font-black uppercase tracking-widest text-white/20">{record.status}</div>
                  </div>
                </div>
              ))}

              {filteredHistory.length === 0 && (
                <div className="py-20 text-center">
                  <History className="w-12 h-12 text-white/5 mx-auto mb-4" />
                  <p className="text-[10px] font-black uppercase tracking-widest text-white/10">No records found for this period</p>
                </div>
              )}
            </div>

            {/* History Summary Bar */}
            <div className="absolute bottom-0 inset-x-0 glass bg-slate-950 px-6 py-4 pb-8 border-t border-white/10 shadow-[0_-20px_40px_rgba(0,0,0,0.5)]">
              <div className="flex items-center justify-between relative z-10">
                <div className="space-y-0.5">
                  <p className="text-[7px] font-black uppercase tracking-widest text-white/20">Period Total</p>
                  <div className="text-2xl font-black text-white tracking-tighter">৳{historyStats.paid.toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-black text-brand">{filteredHistory.length} Payments</p>
                  <p className="text-[6px] font-black uppercase tracking-widest text-brand/40">Registered</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function HouseRentCalendar({ currentMonth, setCurrentMonth, records, onDateClick, onSwipeDown, rentAmount }: {
  currentMonth: Date,
  setCurrentMonth: (d: Date) => void,
  records: RentRecord[],
  onDateClick: (d: Date) => void,
  onSwipeDown?: () => void,
  rentAmount: number
}) {
  const start = startOfMonth(currentMonth);
  const end = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start, end });
  const startDay = getDay(start);

  return (
    <div className="relative group">
      <div className="absolute inset-x-0 -top-6 flex justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
        <ChevronDown className="w-4 h-4 text-white/20 animate-bounce" />
      </div>

      <motion.div 
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.4}
        onDragEnd={(_, info) => {
          if (info.offset.y > 60 && onSwipeDown) onSwipeDown();
        }}
        className="glass bg-white/5 border border-white/10 rounded-[32px] p-4 shadow-2xl relative overflow-hidden"
      >
        <div className="flex items-center justify-between mb-4 px-2">
          <div className="flex flex-col">
            <h3 className="font-bold text-xs tracking-tight flex items-center gap-2">
              <CalendarIcon className="w-3.5 h-3.5 text-brand" />
              {format(currentMonth, 'MMMM yyyy')}
            </h3>
          </div>
          <div className="flex items-center gap-1 p-0.5 bg-white/5 rounded-xl">
            <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-1 hover:bg-white/10 rounded-lg">
              <ChevronLeft className="w-3.5 h-3.5 text-white/40" />
            </button>
            <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-1 hover:bg-white/10 rounded-lg">
              <ChevronRight className="w-3.5 h-3.5 text-white/40" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-y-4">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <div key={i} className="text-center text-[8px] font-black text-white/10 uppercase tracking-widest">{d}</div>
          ))}
          {Array.from({ length: startDay }).map((_, i) => <div key={`empty-${i}`} />)}
          {days.map((day) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const record = records.find(r => r.date === dateStr);
            const isTodayDay = isToday(day);

            return (
              <div key={dateStr} className="relative flex flex-col items-center">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => onDateClick(day)}
                  className={cn(
                    "w-8 h-8 rounded-lg flex flex-col items-center justify-center text-[10px] font-bold transition-all border relative",
                    isTodayDay ? "bg-brand text-white border-brand shadow-[0_0_20px_rgba(14,165,233,0.4)]" :
                    record ? "bg-brand/10 border-brand/20 text-brand" : "text-white/40 border-transparent hover:bg-white/5"
                  )}
                >
                  <span>{format(day, 'd')}</span>
                </motion.button>
                {record && (
                  <div className="mt-1 text-[6px] font-black text-brand tracking-tighter">
                    ৳{record.amountPaid}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}

function RentPaymentModal({ tenant, month, date, existingRecord, onClose }: { tenant: Tenant, month: string, date: string, existingRecord?: RentRecord, onClose: () => void }) {
  const [amount, setAmount] = useState(existingRecord?.amountPaid.toString() ?? tenant.rentAmount.toString());
  const [note, setNote] = useState(existingRecord?.note ?? '');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    const payload = {
      tenantId: tenant.id,
      month,
      date,
      amountPaid: Number(amount),
      status: Number(amount) >= tenant.rentAmount ? 'paid' : 'partial',
      note,
      userId: PUBLIC_USER_ID,
      updatedAt: serverTimestamp()
    };

    try {
      if (existingRecord) {
        await updateDoc(doc(db, 'rent_records', existingRecord.id), payload);
      } else {
        await addDoc(collection(db, 'rent_records'), payload);
      }
      onClose();
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'rent_records');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!existingRecord) return;
    if (confirm('Delete this payment record?')) {
      setLoading(true);
      try {
        await deleteDoc(doc(db, 'rent_records', existingRecord.id));
        onClose();
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, 'rent_records');
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl">
      <motion.div initial={{ y: 200 }} animate={{ y: 0 }} exit={{ y: 200 }} className="w-full max-w-md bg-slate-900 border border-white/10 rounded-[44px] p-8 space-y-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-brand/10 blur-3xl rounded-full -mr-16 -mt-16 pointer-events-none" />
        
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-xl font-bold tracking-tight">{format(parseISO(date), 'MMMM dd, yyyy')}</h4>
            <p className="text-[10px] uppercase font-black tracking-widest text-white/20">Payment for {tenant.name}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full"><X className="w-5 h-5" /></button>
        </div>
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-[9px] font-black uppercase tracking-[0.2em] text-brand/40 ml-3">Paid Amount (৳)</label>
            <input type="number" value={amount} onChange={e => setAmount(e.target.value)} className="w-full p-5 bg-brand/5 border border-brand/20 rounded-2xl text-xl focus:outline-none text-brand font-black" />
          </div>
          <div className="space-y-2">
            <label className="text-[9px] font-black uppercase tracking-[0.2em] text-white/20 ml-3">Any Notes</label>
            <input type="text" value={note} onChange={e => setNote(e.target.value)} placeholder="Ex: Electricity bill combined" className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl text-sm focus:outline-none" />
          </div>
        </div>
        
        <div className="flex gap-3">
          {existingRecord && (
            <motion.button 
              whileTap={{ scale: 0.98 }} 
              onClick={handleDelete} 
              disabled={loading} 
              className="p-5 bg-rose-500/10 text-rose-500 rounded-3xl"
            >
              <Trash2 className="w-6 h-6" />
            </motion.button>
          )}
          <motion.button 
            whileTap={{ scale: 0.98 }} 
            onClick={handleSave} 
            disabled={loading} 
            className="flex-1 py-5 bg-brand text-white font-black uppercase tracking-[0.2em] rounded-3xl shadow-xl shadow-brand/20"
          >
            {loading ? 'Processing...' : existingRecord ? 'Update' : 'Confirm'}
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
