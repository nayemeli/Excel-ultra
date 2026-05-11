import React, { useState, useEffect } from 'react';
import { 
  Zap, ArrowLeft, UserPlus, Users, Calendar as CalendarIcon, 
  DollarSign, Clock, CheckCircle2, History, Plus, Trash2, 
  X, ChevronLeft, ChevronRight, Save, User, Wallet, ChevronDown, Edit2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, addDoc, query, where, onSnapshot, 
  serverTimestamp, doc, updateDoc, deleteDoc, orderBy, 
  getDocs, setDoc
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

interface Laborer {
  id: string;
  name: string;
  dailyRate: number;
  userId: string;
}

interface LaborRecord {
  id: string;
  laborerId: string;
  date: string;
  isPresent: boolean;
  attendanceType: 'half' | 'full' | 'double';
  adjust: number;
  advance: number;
  note: string;
  userId: string;
  createdAt: any;
}

interface ProjectPageProps {
  lang: 'en' | 'bn';
  onBack: () => void;
}

export default function ProjectPage({ lang, onBack }: ProjectPageProps) {
  const t = TRANSLATIONS[lang];
  const [laborers, setLaborers] = useState<Laborer[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [records, setRecords] = useState<LaborRecord[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRate, setNewRate] = useState('');
  const [selectedLaborer, setSelectedLaborer] = useState<Laborer | null>(null);
  const [showingHistory, setShowingHistory] = useState(false);

  // Filtered Laborers
  const filteredLaborers = laborers.filter(l => 
    l.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Fetch Data
  useEffect(() => {
    const q = query(collection(db, 'laborers'), where('userId', '==', PUBLIC_USER_ID));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLaborers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Laborer)));
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const q = query(
      collection(db, 'labor_records'), 
      where('userId', '==', PUBLIC_USER_ID)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setRecords(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as LaborRecord)));
    });
    return unsubscribe;
  }, []);

  const handleAddLaborer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newRate) return;
    try {
      await addDoc(collection(db, 'laborers'), {
        name: newName,
        dailyRate: Number(newRate),
        userId: PUBLIC_USER_ID,
        joinedAt: serverTimestamp()
      });
      setNewName('');
      setNewRate('');
      setShowAddForm(false);
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'laborers');
    }
  };

  const calculateTotalEarned = (labRecords: LaborRecord[], rate: number) => {
    return labRecords.reduce((sum, r) => {
      let multiplier = 0;
      if (r.isPresent) {
        multiplier = 1;
        if (r.attendanceType === 'half') multiplier = 0.5;
        if (r.attendanceType === 'double') multiplier = 2;
      }
      return sum + (rate * multiplier) + (r.adjust || 0); 
    }, 0);
  };

  const calculateTotalPaid = (labRecords: LaborRecord[]) => {
    return labRecords.reduce((sum, r) => sum + (r.advance || 0), 0);
  };

  if (selectedLaborer) {
    return (
      <LaborerDetail
        laborer={selectedLaborer}
        records={records}
        onBack={() => setSelectedLaborer(null)}
        lang={lang}
      />
    );
  }

  return (
    <div className="space-y-6 pb-32">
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
          <div className="flex flex-col">
            <div className="flex items-center gap-2.5">
              <div className="w-1.5 h-6 bg-accent rounded-full shadow-[0_0_20px_rgba(16,185,129,0.4)]" />
              <h2 className="text-2xl font-black font-display tracking-tight text-white/90 uppercase">{t.project}</h2>
            </div>
            <p className="text-[9px] font-black uppercase text-white/20 tracking-widest mt-1 ml-4">Total: {laborers.length} Active</p>
          </div>
        </div>
        <motion.button 
          whileHover={{ scale: 1.05, rotate: 90 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowAddForm(!showAddForm)}
          className="p-3 bg-accent/20 rounded-2xl text-accent border border-accent/20 hover:bg-accent/30 transition-all shadow-lg"
        >
          <UserPlus className="w-5 h-5" />
        </motion.button>
      </div>

      <div className="px-1">
        <div className="relative group">
          <input 
            type="text"
            placeholder="Search laborers..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-11 pr-4 text-xs focus:outline-none focus:border-accent/40 transition-all"
          />
          <User className="w-4 h-4 text-white/20 absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-accent transition-colors" />
        </div>
      </div>

      <AnimatePresence>
        {showAddForm && (
          <motion.form 
            initial={{ height: 0, opacity: 0, y: -20 }}
            animate={{ height: 'auto', opacity: 1, y: 0 }}
            exit={{ height: 0, opacity: 0, y: -20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            onSubmit={handleAddLaborer}
            className="glass bg-white/5 border border-white/10 rounded-[32px] p-6 space-y-4 overflow-hidden shadow-2xl relative"
          >
            <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-accent/20 to-transparent" />
            <h3 className="text-[10px] font-black uppercase tracking-widest text-white/30">{t.addMember}</h3>
            <div className="space-y-3">
              <input 
                type="text" 
                placeholder="Name" 
                value={newName}
                onChange={e => setNewName(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm focus:outline-none focus:border-accent/40 transition-colors"
              />
              <input 
                type="number" 
                placeholder="Daily Rate (৳)" 
                value={newRate}
                onChange={e => setNewRate(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm focus:outline-none focus:border-accent/40 transition-colors"
              />
            </div>
            <motion.button 
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-4 bg-accent text-white font-black uppercase tracking-widest rounded-2xl shadow-lg shadow-accent/20"
            >
              Register
            </motion.button>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-3 gap-2">
        {filteredLaborers.map((laborer, idx) => {
          const labRecords = records.filter(r => r.laborerId === laborer.id);
          const stats = {
            earned: calculateTotalEarned(labRecords, laborer.dailyRate),
            paid: calculateTotalPaid(labRecords)
          };
          const due = stats.earned - stats.paid;
          const isNegative = due < 0; 

          return (
            <motion.div 
              key={laborer.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05, type: 'spring', damping: 25 }}
              onClick={() => setSelectedLaborer(laborer)}
              className="glass bg-white/5 border border-white/10 rounded-[12px] p-1.5 flex flex-col items-center text-center cursor-pointer group hover:bg-white/10 hover:border-accent/30 transition-all duration-300 shadow-xl relative overflow-hidden"
            >
              <div className={cn(
                "w-full h-0.5 absolute top-0 left-0",
                due === 0 ? "bg-white/10" : isNegative ? "bg-brand" : "bg-red-500"
              )} />

              <div className="w-6 h-6 rounded-md bg-white/5 flex items-center justify-center mb-1 group-hover:bg-accent/10 transition-colors">
                <User className="w-3 h-3 text-white/20 group-hover:text-accent transition-colors" />
              </div>

              <div className="space-y-0 overflow-hidden w-full mb-1">
                <h4 className="font-bold text-[8px] leading-tight transition-colors group-hover:text-white truncate">{laborer.name}</h4>
                <p className="text-[6px] uppercase font-bold text-white/10 tracking-tightest">৳{laborer.dailyRate}</p>
              </div>

              <div className={cn(
                "px-1 py-0.5 rounded-full text-[7px] font-black tracking-tightest",
                due === 0 ? "bg-white/5 text-white/40" : 
                isNegative ? "bg-brand/10 text-brand" : "bg-red-500/10 text-red-500"
              )}>
                ৳{Math.abs(due)}
              </div>
            </motion.div>
          );
        })}
      </div>

    </div>
  );
}

function LaborerDetail({ laborer, records, onBack, lang }: { laborer: Laborer, records: LaborRecord[], onBack: () => void, lang: string }) {
  const t = TRANSLATIONS[lang as 'en' | 'bn'];
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showingHistory, setShowingHistory] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'week' | 'month' | 'year'>('all');

  const laborerRecords = records.filter(r => r.laborerId === laborer.id);

  const stats = {
    earned: laborerRecords.reduce((sum, r) => {
      let multiplier = 0;
      if (r.isPresent) {
        multiplier = 1;
        if (r.attendanceType === 'half') multiplier = 0.5;
        if (r.attendanceType === 'double') multiplier = 2;
      }
      return sum + (laborer.dailyRate * multiplier) + (r.adjust || 0);
    }, 0),
    paid: laborerRecords.reduce((sum, r) => sum + (r.advance || 0), 0),
    daysPresent: laborerRecords.filter(r => r.isPresent).length
  };

  const filteredHistory = laborerRecords
    .filter(record => {
      const date = new Date(record.date);
      const now = new Date();
      if (historyFilter === 'week') return isAfter(date, subDays(now, 7));
      if (historyFilter === 'month') return isAfter(date, subDays(now, 30));
      if (historyFilter === 'year') return isAfter(date, subYears(now, 1));
      return true;
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const historyStats = {
    earned: filteredHistory.reduce((sum, r) => {
      let mult = 0;
      if (r.isPresent) {
        mult = 1;
        if (r.attendanceType === 'half') mult = 0.5;
        if (r.attendanceType === 'double') mult = 2;
      }
      return sum + (laborer.dailyRate * mult) + (r.adjust || 0);
    }, 0),
    paid: filteredHistory.reduce((sum, r) => sum + (r.advance || 0), 0)
  };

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
          <div>
            <h2 className="text-xl font-bold tracking-tight">{laborer.name}</h2>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 text-white/20 group">
                <span className="w-1 h-1 rounded-full bg-accent" />
                <p className="text-[9px] uppercase font-black tracking-widest">Rate: ৳{laborer.dailyRate}</p>
              </div>
              <div className="flex items-center gap-1.5 text-white/20">
                <span className="w-1 h-1 rounded-full bg-brand" />
                <p className="text-[9px] uppercase font-black tracking-widest">{stats.daysPresent} Days</p>
              </div>
            </div>
          </div>
        </div>
        <motion.button 
          whileHover={{ scale: 1.1, color: '#ef4444' }}
          whileTap={{ scale: 0.9 }}
          onClick={async () => {
            if (confirm(`Delete ${laborer.name}?`)) {
              await deleteDoc(doc(db, 'laborers', laborer.id));
              onBack();
            }
          }}
          className="p-3 text-white/10 transition-colors"
        >
          <Trash2 className="w-5 h-5" />
        </motion.button>
      </div>

      {/* Calendar Section */}
      <CalendarView 
        currentMonth={currentMonth}
        setCurrentMonth={setCurrentMonth}
        records={records}
        onDateClick={setSelectedDate}
        onSwipeDown={() => setShowingHistory(true)}
        balance={stats.earned - stats.paid}
      />

      {/* Stats Summary */}
      {/* Combined Cash Flow Card */}
      <div className="glass bg-white/5 border border-white/10 rounded-[32px] p-6 space-y-6 relative overflow-hidden group">
        <div className="grid grid-cols-2 gap-8 relative z-10">
          <div className="space-y-1">
            <p className="text-[9px] font-black uppercase tracking-widest text-white/20">{t.totalEarned}</p>
            <div className="text-2xl font-black font-display text-white/90">৳{stats.earned.toLocaleString()}</div>
          </div>
          <div className="space-y-1 text-right">
            <p className="text-[9px] font-black uppercase tracking-widest text-white/20">{t.totalPaid}</p>
            <div className="text-2xl font-black font-display text-brand">৳{stats.paid.toLocaleString()}</div>
          </div>
        </div>

        {/* Line Level (Progress Bar) */}
        <div className="space-y-3 relative z-10">
          <div className="flex justify-between text-[7px] font-black uppercase tracking-[0.2em] text-white/10 px-1">
            <span>{lang === 'bn' ? 'পরিশোধের অগ্রগতি' : 'Payment Progress'}</span>
            <span>{Math.round((stats.paid / (stats.earned || 1)) * 100)}%</span>
          </div>
          <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden flex">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min((stats.paid / (stats.earned || 1)) * 100, 100)}%` }}
              className="h-full bg-brand shadow-[0_0_15px_rgba(74,222,128,0.5)]"
            />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {selectedDate && (
          <DateEntryModal
            laborer={laborer}
            date={selectedDate}
            existingRecord={records.find(r => r.date === format(selectedDate, 'yyyy-MM-dd'))}
            onClose={() => setSelectedDate(null)}
            lang={lang}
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
                <h2 className="text-xl font-black uppercase tracking-tight">Report & History</h2>
                <button 
                  onClick={() => setShowingHistory(false)}
                  className="p-3 bg-white/5 rounded-full"
                >
                  <ChevronDown className="w-5 h-5" />
                </button>
              </div>

              {/* Advanced Filter Tabs */}
              <div className="flex p-1 bg-white/5 rounded-2xl gap-1">
                {(['week', 'month', 'year', 'all'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setHistoryFilter(filter)}
                    className={cn(
                      "flex-1 py-2 text-[8px] font-black uppercase tracking-widest rounded-xl transition-all",
                      historyFilter === filter ? "bg-accent text-white shadow-lg shadow-accent/20" : "text-white/20 hover:text-white/40"
                    )}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 pb-48 space-y-2">
              {filteredHistory.map((record) => (
                <motion.div
                  key={record.id}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setSelectedDate(new Date(record.date));
                    setShowingHistory(false);
                  }}
                  className="glass bg-white/5 border border-white/10 rounded-2xl p-3 relative group active:scale-95 transition-transform"
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black",
                        record.isPresent ? "bg-accent/10 text-accent" : "bg-white/5 text-white/20"
                      )}>
                        {record.attendanceType[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-white/90">{format(new Date(record.date), 'MMM dd')}</p>
                        <p className="text-[7px] font-black uppercase tracking-[0.1em] text-white/20">
                          {record.note ? record.note : (record.isPresent ? 'Present' : 'Absent')}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-3">
                        {/* Daily Earned (Hajira) */}
                        <div className="text-right">
                          <p className="text-[9px] font-black text-white/60">
                            ৳{((record.isPresent ? (laborer.dailyRate * (record.attendanceType === 'half' ? 0.5 : record.attendanceType === 'double' ? 2 : 1)) : 0) + (record.adjust || 0)).toLocaleString()}
                          </p>
                          <p className="text-[6px] font-black uppercase tracking-widest text-white/10">{lang === 'bn' ? 'আয়' : 'Earned'}</p>
                        </div>

                        {/* Advance */}
                        {(record.advance || 0) > 0 && (
                          <div className="text-right px-2 py-1 bg-brand/5 border border-brand/20 rounded-lg">
                            <p className="text-[9px] font-black text-brand">
                              -৳{record.advance.toLocaleString()}
                            </p>
                            <p className="text-[6px] font-black uppercase tracking-widest text-brand/40">Adv</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}

              {filteredHistory.length === 0 && (
                <div className="py-20 text-center">
                  <History className="w-12 h-12 text-white/5 mx-auto mb-4" />
                  <p className="text-[10px] font-black uppercase tracking-widest text-white/10">No records found for this period</p>
                </div>
              )}
            </div>

            {/* Bottom Summary Bar */}
            <div className="absolute bottom-0 inset-x-0 glass bg-slate-950 px-6 py-4 pb-8 border-t border-white/10 shadow-[0_-20px_40px_rgba(0,0,0,0.5)]">
              <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-accent/30 to-transparent" />
              <div className="flex items-center justify-between relative z-10">
                <div className="space-y-0.5">
                  <p className="text-[7px] font-black uppercase tracking-widest text-white/20">{lang === 'bn' ? 'বকেয়া ব্যালেন্স' : 'Net Balance'}</p>
                  <div className="text-2xl font-black text-white tracking-tighter shadow-accent/20">৳{(historyStats.earned - historyStats.paid).toLocaleString()}</div>
                </div>
                <div className="flex items-center gap-5">
                  <div className="text-right">
                    <p className="text-[9px] font-black text-white/80">৳{historyStats.earned.toLocaleString()}</p>
                    <p className="text-[6px] font-black uppercase tracking-widest text-white/20">{lang === 'bn' ? 'আয়' : 'Earned'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] font-black text-brand">৳{historyStats.paid.toLocaleString()}</p>
                    <p className="text-[6px] font-black uppercase tracking-widest text-brand/40">{lang === 'bn' ? 'পরিশোধ' : 'Paid'}</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}


function CalendarView({ currentMonth, setCurrentMonth, records, onDateClick, onSwipeDown, balance }: { 
  currentMonth: Date, 
  setCurrentMonth: (d: Date) => void, 
  records: LaborRecord[],
  onDateClick: (d: Date) => void,
  onSwipeDown?: () => void,
  balance?: number
}) {
  const start = startOfMonth(currentMonth);
  const end = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start, end });
  const startDay = getDay(start);

  const monthName = format(currentMonth, 'MMMM yyyy');

  return (
    <div className="relative group">
      {/* Pull Indicator */}
      <div className="absolute inset-x-0 -top-6 flex justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
        <div className="flex flex-col items-center gap-1">
          <ChevronDown className="w-4 h-4 text-white/20 animate-bounce" />
        </div>
      </div>

      <motion.div 
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.4}
        onDragEnd={(_, info) => {
          if (info.offset.y > 60 && onSwipeDown) {
            onSwipeDown();
          }
        }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', damping: 20 }}
        className="glass bg-white/5 border border-white/10 rounded-[32px] p-4 shadow-2xl relative overflow-hidden active:cursor-grabbing hover:border-white/20 transition-colors"
      >
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        
        <div className="flex items-center justify-between mb-4 px-2">
          <div className="flex flex-col">
            <h3 className="font-bold text-xs tracking-tight flex items-center gap-2">
              <CalendarIcon className="w-3.5 h-3.5 text-accent" />
              {monthName}
            </h3>
            {balance !== undefined && (
              <p className={cn(
                "text-[8px] font-black uppercase tracking-widest mt-0.5 ml-5",
                balance > 0 ? "text-white/40" : "text-accent"
              )}>
                Balance: ৳{Math.abs(balance).toLocaleString()}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1 p-0.5 bg-white/5 rounded-xl">
            <motion.button 
              whileTap={{ scale: 0.9 }}
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} 
              className="p-1 hover:bg-white/10 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-white/40" />
            </motion.button>
            <motion.button 
              whileTap={{ scale: 0.9 }}
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} 
              className="p-1 hover:bg-white/10 rounded-lg transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5 text-white/40" />
            </motion.button>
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
            const hasActivity = record && (record.isPresent || (record.advance && record.advance > 0) || (record.adjust && record.adjust > 0));
            const hasAdvance = record && (record.advance || 0) > 0;

            return (
              <div key={dateStr} className="relative flex flex-col items-center">
                <motion.button 
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => onDateClick(day)}
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-bold transition-all relative group",
                    isToday(day) 
                      ? "bg-brand text-white shadow-[0_0_20px_rgba(74,222,128,0.4)]" 
                      : hasActivity 
                        ? cn(
                            "text-accent shadow-[0_0_15px_rgba(16,185,129,0.3)] border border-accent/30",
                            balance && balance < 0 ? "bg-accent/10" : "bg-white/5"
                          )
                        : "text-white/40 border border-transparent hover:bg-white/5",
                    hasAdvance && !isToday(day) && "ring-1 ring-brand/30"
                  )}
                >
                  {format(day, 'd')}
                </motion.button>
                {record?.isPresent && (
                  <div className="mt-0.5 text-[6px] font-black uppercase text-accent/40 tracking-tightest">
                    ৳{((record.isPresent ? (laborer.dailyRate * (record.attendanceType === 'half' ? 0.5 : record.attendanceType === 'double' ? 2 : 1)) : 0) + (record.adjust || 0)).toLocaleString()}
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


function DateEntryModal({ laborer, date, existingRecord, onClose, lang }: { 
  laborer: Laborer, 
  date: Date, 
  existingRecord?: LaborRecord, 
  onClose: () => void,
  lang: string
}) {
  const t = TRANSLATIONS[lang as 'en' | 'bn'] as any;
  const [isPresent, setIsPresent] = useState(existingRecord?.isPresent ?? true);
  const [attendanceType, setAttendanceType] = useState<'half' | 'full' | 'double'>(existingRecord?.attendanceType ?? 'full');
  const [adjust, setAdjust] = useState(existingRecord?.adjust?.toString() || '');
  const [advance, setAdvance] = useState(existingRecord?.advance?.toString() || '');
  const [note, setNote] = useState(existingRecord?.note ?? '');
  const [loading, setLoading] = useState(false);
  const [isAdjustMode, setIsAdjustMode] = useState(false);

  useEffect(() => {
    if (existingRecord?.adjust && existingRecord.adjust !== 0 && !existingRecord.isPresent) {
      setIsAdjustMode(true);
    }
  }, [existingRecord]);

  const currentAttendanceValue = (isPresent ? (laborer.dailyRate * (attendanceType === 'half' ? 0.5 : attendanceType === 'double' ? 2 : 1)) : 0);
  const currentTotal = currentAttendanceValue + Number(adjust || 0);

  const handleTotalChange = (val: string) => {
    const newTotal = Number(val);
    const newAdjust = newTotal - currentAttendanceValue;
    setAdjust(newAdjust === 0 ? '' : newAdjust.toString());
  };

  const handleSave = async () => {
    setLoading(true);
    const dateStr = format(date, 'yyyy-MM-dd');
    
    const payload: any = {
      laborerId: laborer.id,
      date: dateStr,
      isPresent,
      attendanceType,
      adjust: Number(adjust),
      advance: Number(advance),
      note,
      userId: PUBLIC_USER_ID,
      createdAt: existingRecord ? existingRecord.createdAt : serverTimestamp()
    };

    try {
      if (existingRecord) {
        await updateDoc(doc(db, 'labor_records', existingRecord.id), payload);
      } else {
        await addDoc(collection(db, 'labor_records'), payload);
      }
      onClose();
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'labor_records');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl"
    >
      <motion.div 
        initial={{ y: 200, scale: 0.9, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        exit={{ y: 200, scale: 0.9, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="w-full max-w-md bg-slate-900 border border-white/10 rounded-[44px] p-8 space-y-6 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 blur-3xl rounded-full -mr-16 -mt-16 pointer-events-none" />
        
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-xl font-bold tracking-tight">{format(date, 'MMMM dd, yyyy')}</h4>
            <p className="text-[10px] uppercase font-black tracking-widest text-white/20">{t.attendance} for {laborer.name}</p>
          </div>
          <motion.button 
            whileHover={{ rotate: 90 }}
            whileTap={{ scale: 0.8 }}
            onClick={onClose} 
            className="p-2 hover:bg-white/5 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-white/40" />
          </motion.button>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Toggle Hajira */}
            <motion.div 
              whileTap={{ scale: 0.98 }}
              onClick={() => setIsPresent(!isPresent)}
              className={cn(
                "flex flex-col items-center justify-center p-4 rounded-[28px] border transition-all cursor-pointer group gap-2 relative overflow-hidden",
                isPresent ? "bg-accent/5 border-accent/20" : "bg-white/5 border-white/5 opacity-50"
              )}
            >
              <Clock className={cn("w-5 h-5", isPresent ? "text-accent" : "text-white/20")} />
              <div className="text-[10px] font-black uppercase tracking-widest">{isPresent ? 'Present' : 'Absent'}</div>
              {isPresent && <motion.div layoutId="active-bg" className="absolute inset-0 bg-accent/5 pointer-events-none" />}
            </motion.div>

            {/* Adjust Toggle Slider style */}
            <motion.div 
              whileTap={{ scale: 0.98 }}
              onClick={() => setIsAdjustMode(!isAdjustMode)}
              className={cn(
                "flex flex-col items-center justify-center p-4 rounded-[28px] border transition-all cursor-pointer group gap-2 relative overflow-hidden",
                isAdjustMode ? "bg-brand/5 border-brand/20" : "bg-white/5 border-white/5 opacity-50"
              )}
            >
              <Zap className={cn("w-5 h-5", isAdjustMode ? "text-brand" : "text-white/20")} />
              <div className="text-[10px] font-black uppercase tracking-widest">Adjust</div>
              {isAdjustMode && <motion.div layoutId="active-bg-2" className="absolute inset-0 bg-brand/5 pointer-events-none" />}
            </motion.div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Attendance Type Vertical Slider */}
            <div className={cn(
              "glass bg-white/5 border border-white/10 rounded-[24px] p-1 flex flex-col gap-1 transition-all relative",
              !isPresent && "opacity-20 pointer-events-none blur-sm"
            )}>
              {(['half', 'full', 'double'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setAttendanceType(type)}
                  className={cn(
                    "w-full text-[7px] font-black uppercase tracking-widest rounded-[18px] transition-all py-2 relative z-10",
                    attendanceType === type ? "text-white" : "text-white/20"
                  )}
                >
                  <span className="relative z-10">{type}</span>
                  {attendanceType === type && (
                    <motion.div 
                      layoutId="attendance-slider"
                      className="absolute inset-0 bg-accent rounded-[18px] shadow-lg shadow-accent/20"
                      transition={{ type: 'spring', damping: 20, stiffness: 300 }}
                    />
                  )}
                </button>
              ))}
            </div>

            <div className="space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase tracking-[0.2em] text-brand/40 ml-3">Advance (৳)</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={advance}
                    placeholder="0"
                    onChange={e => setAdvance(e.target.value)}
                    className="w-full p-4 bg-brand/5 border border-brand/20 rounded-2xl text-sm focus:outline-none focus:border-brand/40 text-brand font-black"
                  />
                  <Wallet className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-brand/20" />
                </div>
              </div>
              
              <div className="p-4 bg-white/5 rounded-[28px] border border-white/5 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-2 opacity-5">
                  <Zap className="w-8 h-8 text-accent" />
                </div>
                <div className="flex items-center justify-between mb-1">
                  <div className="text-[7px] font-black uppercase tracking-widest text-white/20">Daily Total</div>
                  <Edit2 className="w-2.5 h-2.5 text-white/10 group-focus-within:text-accent transition-colors" />
                </div>
                <input 
                  type="number"
                  value={currentTotal || ''}
                  onChange={(e) => handleTotalChange(e.target.value)}
                  className="w-full bg-transparent border-none p-0 text-xl font-black text-white focus:outline-none placeholder:text-white/10"
                  placeholder="0"
                />
              </div>
            </div>
          </div>

          <AnimatePresence>
            {isAdjustMode && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="space-y-2"
              >
                <label className="text-[9px] font-black uppercase tracking-[0.2em] text-white/20 ml-3">Adjustment Amount (৳)</label>
                <input 
                  type="number" 
                  autoFocus
                  value={adjust}
                  placeholder="0"
                  onChange={e => setAdjust(e.target.value)}
                  className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl text-sm focus:outline-none focus:border-accent/40 shadow-inner"
                />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[9px] font-black uppercase tracking-[0.2em] text-white/20 ml-3">{t.notes}</label>
              
              <div className="flex-1 ml-4 overflow-hidden mask-fade-right">
                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                  {['Bonus', 'Advance', 'Hajira', 'Khanar', 'Others', 'Extra'].map(shortcut => (
                    <button
                      key={shortcut}
                      onClick={() => setNote(shortcut)}
                      className="px-3 py-1.5 whitespace-nowrap bg-white/5 hover:bg-white/10 border border-white/5 rounded-full text-[8px] font-black uppercase tracking-widest text-white/40 hover:text-white transition-all"
                    >
                      {shortcut}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <textarea 
              placeholder="Note..."
              value={note}
              onChange={e => setNote(e.target.value)}
              rows={2}
              className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl text-sm focus:outline-none resize-none transition-colors focus:border-white/20"
            />
          </div>
        </div>

        <motion.button 
          disabled={loading}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleSave}
          className="w-full py-5 bg-accent text-white font-black uppercase tracking-[0.3em] rounded-3xl shadow-2xl shadow-accent/20 flex items-center justify-center gap-3 text-xs"
        >
          {loading ? (
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />
          ) : (
            <><Save className="w-5 h-5" /> {t.saveLog}</>
          )}
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

