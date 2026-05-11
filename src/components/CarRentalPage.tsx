import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, Plus, Trash2, Search, Car, User, 
  MapPin, Clock, Navigation, DollarSign, 
  FileText, CheckCircle2, AlertCircle, ChevronRight,
  ChevronLeft, Calendar as CalendarIcon, Save, X, ChevronDown, History
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, addDoc, query, where, onSnapshot, 
  serverTimestamp, doc, updateDoc, deleteDoc, orderBy
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { TRANSLATIONS, PUBLIC_USER_ID } from '../types';
import { cn } from '../lib/utils';
import { 
  format, startOfMonth, endOfMonth, eachDayOfInterval, 
  isSameMonth, isSameDay, addMonths, subMonths, parseISO,
  startOfDay, isAfter, subDays, subYears
} from 'date-fns';

interface Customer {
  id: string;
  name: string;
  phone: string;
  userId: string;
}

interface Trip {
  id: string;
  customerId: string;
  destination: string;
  distance: string;
  duration: string;
  totalCharge: number;
  paidAmount: number;
  date: string;
  userId: string;
  createdAt?: any;
}

interface CarRentalPageProps {
  lang: 'en' | 'bn';
  onBack: () => void;
}

export default function CarRentalPage({ lang, onBack }: CarRentalPageProps) {
  const t = TRANSLATIONS[lang] as any;
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  
  // New Customer Form
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'rental_customers'), where('userId', '==', PUBLIC_USER_ID));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setCustomers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Customer)));
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const q = query(
      collection(db, 'rental_trips'), 
      where('userId', '==', PUBLIC_USER_ID)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setTrips(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Trip)));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'rental_trips');
    });
    return unsubscribe;
  }, []);

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName) return;
    try {
      await addDoc(collection(db, 'rental_customers'), {
        name: custName,
        phone: custPhone,
        userId: PUBLIC_USER_ID,
        createdAt: serverTimestamp()
      });
      setCustName(''); setCustPhone(''); setShowAddCustomer(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'rental_customers');
    }
  };

  if (selectedCustomer) {
    return (
      <CustomerStatement 
        customer={selectedCustomer} 
        trips={trips.filter(t => t.customerId === selectedCustomer.id)}
        onBack={() => setSelectedCustomer(null)}
        lang={lang}
      />
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6 pb-40"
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
            <div className="w-1.5 h-6 bg-brand rounded-full shadow-[0_0_20px_rgba(74,222,128,0.4)]" />
            <h2 className="text-2xl font-black font-display tracking-tight text-white/90">{t.carRental}</h2>
          </div>
        </div>
      </div>

      <div className="glass bg-white/5 border border-white/10 rounded-[40px] p-8 space-y-6 shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
          <Car className="w-24 h-24 rotate-12" />
        </div>

        <div className="grid grid-cols-2 gap-8 relative z-10">
          <div className="space-y-1">
            <p className="text-[10px] font-black uppercase tracking-widest text-white/20">Grand Total Earnings</p>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-black font-display text-white/90">৳{trips.reduce((sum, t) => sum + t.totalCharge, 0).toLocaleString()}</span>
            </div>
          </div>
          <div className="space-y-1 text-right">
            <p className="text-[10px] font-black uppercase tracking-widest text-brand/40">Total Outstanding</p>
            <div className="flex items-baseline gap-1 justify-end">
              <span className="text-3xl font-black font-display text-brand">৳{trips.reduce((sum, t) => sum + (t.totalCharge - t.paidAmount), 0).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Comparison Bar */}
        <div className="space-y-3 relative z-10">
          <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden flex">
            {trips.length > 0 ? (
              <>
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(trips.reduce((sum, t) => sum + t.paidAmount, 0) / trips.reduce((sum, t) => sum + t.totalCharge, 0)) * 100}%` }}
                  className="h-full bg-brand shadow-[0_0_20px_rgba(74,222,128,0.5)]"
                />
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${((trips.reduce((sum, t) => sum + (t.totalCharge - t.paidAmount), 0)) / trips.reduce((sum, t) => sum + t.totalCharge, 0)) * 100}%` }}
                  className="h-full bg-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.5)]"
                />
              </>
            ) : (
              <div className="w-full h-full bg-white/10" />
            )}
          </div>
          <div className="flex justify-between items-center px-1">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-brand" />
              <span className="text-[8px] font-black uppercase tracking-[0.2em] text-white/30">Collected</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[8px] font-black uppercase tracking-[0.2em] text-rose-400/60">Pending</span>
              <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end pr-2">
        <motion.button 
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowAddCustomer(!showAddCustomer)}
          className="flex items-center gap-3 px-6 py-3.5 bg-brand text-black font-black uppercase tracking-widest text-[10px] rounded-2xl shadow-xl shadow-brand/20 transition-all hover:shadow-brand/30"
        >
          <Plus className="w-4 h-4" />
          {t.newCustomer || 'Add New Client'}
        </motion.button>
      </div>

      <AnimatePresence>
        {showAddCustomer && (
          <motion.form 
            initial={{ height: 0, opacity: 0, y: -20 }}
            animate={{ height: 'auto', opacity: 1, y: 0 }}
            exit={{ height: 0, opacity: 0, y: -20 }}
            onSubmit={handleAddCustomer}
            className="glass bg-white/5 border border-white/10 rounded-[32px] p-6 space-y-4 overflow-hidden shadow-2xl relative"
          >
            <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-brand/20 to-transparent" />
            <h3 className="text-[10px] font-black uppercase tracking-widest text-white/30">{t.newCustomer}</h3>
            <div className="space-y-3">
              <input 
                type="text" 
                placeholder="Full Name" 
                value={custName} 
                onChange={e => setCustName(e.target.value)} 
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm outline-none focus:border-brand/40 focus:bg-white/[0.08] transition-all"
              />
              <input 
                type="text" 
                placeholder="Mobile Number" 
                value={custPhone} 
                onChange={e => setCustPhone(e.target.value)} 
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm outline-none focus:border-brand/40 focus:bg-white/[0.08] transition-all"
              />
            </div>
            <button className="w-full py-4 bg-brand text-black font-black uppercase tracking-widest rounded-2xl shadow-lg shadow-brand/20">
              {t.save}
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="grid gap-4">
        {customers.map((cust, idx) => {
          const custTrips = trips.filter(t => t.customerId === cust.id);
          const totalEarned = custTrips.reduce((sum, t) => sum + t.totalCharge, 0);
          const totalPaid = custTrips.reduce((sum, t) => sum + t.paidAmount, 0);
          const balance = totalEarned - totalPaid;

          return (
            <motion.div 
              key={cust.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              onClick={() => setSelectedCustomer(cust)}
              className="glass bg-white/5 border border-white/10 rounded-[32px] p-6 cursor-pointer hover:bg-white/[0.07] hover:border-brand/30 transition-all group relative overflow-hidden shadow-xl"
            >
              <div className={cn(
                "absolute top-0 left-0 w-1.5 h-full transition-all duration-500",
                balance > 0 ? "bg-brand shadow-[0_0_20px_rgba(74,222,128,0.4)]" : "bg-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.4)]"
              )} />
              
              <div className="flex justify-between items-start pl-4">
                <div>
                  <h4 className="font-bold text-lg group-hover:text-white transition-colors">{cust.name}</h4>
                  <p className="text-[10px] font-black uppercase tracking-widest text-white/20 mt-1">{cust.phone || 'No Contact'}</p>
                </div>
                <div className="text-right">
                  <div className={cn(
                    "text-xl font-black font-display tracking-tightest",
                    balance > 0 ? "text-brand" : "text-rose-400"
                  )}>
                    ৳{balance.toLocaleString()}
                  </div>
                  <p className="text-[8px] font-black uppercase tracking-widest text-white/15">{balance > 0 ? t.dueAmount : 'Cleared'}</p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between pl-4">
                <div className="flex gap-6">
                  <div>
                    <p className="text-[8px] font-black uppercase tracking-widest text-white/20">Total Business</p>
                    <p className="text-xs font-bold text-white/50">৳{totalEarned.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-[8px] font-black uppercase tracking-widest text-white/20">Active Trips</p>
                    <p className="text-xs font-bold text-white/50">{custTrips.length} Logs</p>
                  </div>
                </div>
                <motion.div whileHover={{ x: 5 }} className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center text-white/20 group-hover:text-brand/50 group-hover:bg-brand/10 transition-all">
                  <ChevronRight className="w-5 h-5" />
                </motion.div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}

function CustomerStatement({ customer, trips, onBack, lang }: { customer: Customer, trips: Trip[], onBack: () => void, lang: string }) {
  const t = TRANSLATIONS[lang] as any;
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showingHistory, setShowingHistory] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'day' | 'week' | 'month' | 'custom'>('all');
  const [startDate, setStartDate] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  const totalCharge = trips.reduce((sum, t) => sum + t.totalCharge, 0);
  const totalPaid = trips.reduce((sum, t) => sum + t.paidAmount, 0);
  const due = totalCharge - totalPaid;

  const filteredTrips = trips
    .filter(trip => {
      const date = startOfDay(new Date(trip.date));
      const now = startOfDay(new Date());
      if (historyFilter === 'day') return isSameDay(date, now);
      if (historyFilter === 'week') return isAfter(date, subDays(now, 7));
      if (historyFilter === 'month') return isAfter(date, subDays(now, 30));
      if (historyFilter === 'custom') {
        const s = startOfDay(new Date(startDate));
        const e = startOfDay(new Date(endDate));
        return (isAfter(date, s) || isSameDay(date, s)) && (isAfter(e, date) || isSameDay(date, e));
      }
      return true;
    })
    .sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      if (dateA !== dateB) return dateB - dateA;
      const timeA = a.createdAt?.seconds || 0;
      const timeB = b.createdAt?.seconds || 0;
      return timeB - timeA;
    });

  // Group by date
  const groupedHistory = filteredTrips.reduce((groups: { [key: string]: { trips: Trip[], total: number, bills: number } }, trip) => {
    const d = trip.date;
    if (!groups[d]) groups[d] = { trips: [], total: 0, bills: 0 };
    groups[d].trips.push(trip);
    groups[d].total += trip.paidAmount;
    groups[d].bills += trip.totalCharge;
    return groups;
  }, {});

  const historyStats = {
    total: filteredTrips.reduce((sum, t) => sum + t.totalCharge, 0),
    paid: filteredTrips.reduce((sum, t) => sum + t.paidAmount, 0)
  };

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const getTripsForDay = (date: Date) => {
    return trips.filter(t => isSameDay(parseISO(t.date), date));
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6 pb-40">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-4">
          <motion.button 
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }} 
            onClick={onBack} 
            className="p-2 hover:bg-white/10 rounded-full"
          >
            <ArrowLeft className="w-6 h-6 text-white/60" />
          </motion.button>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white/90">{customer.name}</h2>
            <p className="text-[10px] uppercase font-black tracking-widest text-white/20">{t.statement}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <motion.button 
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowingHistory(true)}
            className="p-3 bg-white/5 rounded-2xl text-white/40 border border-white/10 hover:bg-white/10 transition-all font-bold text-xs"
          >
            <History className="w-5 h-5" />
          </motion.button>
          <motion.button 
            whileHover={{ scale: 1.1, color: '#ef4444' }}
            whileTap={{ scale: 0.9 }}
            onClick={async () => {
              if (confirm('Delete this customer and all associated trip records permanently?')) {
                try {
                  // Delete all trips first
                  const tripsToDelete = trips.filter(t => t.customerId === customer.id);
                  const deletePromises = tripsToDelete.map(t => deleteDoc(doc(db, 'rental_trips', t.id)));
                  await Promise.all(deletePromises);
                  
                  // Then delete customer
                  await deleteDoc(doc(db, 'rental_customers', customer.id));
                  onBack();
                } catch (e) {
                  handleFirestoreError(e, OperationType.DELETE, 'rental_customers');
                }
              }
            }}
            className="p-3 bg-white/5 text-rose-500/40 border border-white/10 hover:bg-rose-500/10 hover:text-rose-500 rounded-2xl transition-all"
          >
            <Trash2 className="w-5 h-5" />
          </motion.button>
        </div>
      </div>

      {/* Modern Calendar with Swipe */}
      <div className="relative group">
        <div className="absolute inset-x-0 -top-6 flex justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          <ChevronDown className="w-4 h-4 text-white/20 animate-bounce" />
        </div>
        <motion.section 
          className="glass bg-white/5 border border-white/10 rounded-[32px] p-6 shadow-2xl relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
               <div className="w-10 h-10 rounded-2xl bg-brand/10 flex items-center justify-center text-brand">
                 <CalendarIcon className="w-5 h-5" />
               </div>
               <div className="font-bold text-lg tracking-tight">{format(currentMonth, 'MMMM yyyy')}</div>
            </div>
            <div className="flex gap-1">
              <button onClick={prevMonth} className="p-2 hover:bg-white/10 rounded-xl transition-colors"><ChevronLeft className="w-5 h-5" /></button>
              <button onClick={nextMonth} className="p-2 hover:bg-white/10 rounded-xl transition-colors"><ChevronRight className="w-5 h-5" /></button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <div key={i} className="text-[10px] font-black text-white/10 py-2">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {eachDayOfInterval({ start: startOfMonth(currentMonth), end: endOfMonth(currentMonth) }).map((date) => {
              const dayTrips = trips.filter(t => isSameDay(parseISO(t.date), date));
              const totalOnDay = dayTrips.reduce((sum, t) => sum + t.totalCharge, 0);
              const isTodayDay = isSameDay(date, new Date());

              return (
                <div key={date.toString()} className="flex flex-col items-center">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSelectedDate(date)}
                    className={cn(
                      "w-10 h-10 rounded-lg flex flex-col items-center justify-center relative transition-all group border",
                      dayTrips.length > 0 ? "bg-brand/20 border-brand/30" : "bg-white/[0.03] border-transparent hover:bg-white/10",
                      isTodayDay && "border-brand shadow-[0_0_20px_rgba(74,222,128,0.4)]"
                    )}
                  >
                    <div className={cn(
                      "text-xs font-bold transition-colors",
                      dayTrips.length > 0 || isTodayDay ? "text-brand" : "text-white/40 group-hover:text-white/70"
                    )}>
                      {format(date, 'd')}
                    </div>
                  </motion.button>
                  {totalOnDay > 0 && (
                    <div className="mt-1 flex flex-col items-center gap-0.5">
                      <div className="text-[6px] font-black text-brand tracking-tighter">
                        ৳{totalOnDay >= 1000 ? (totalOnDay / 1000).toFixed(1) + 'k' : totalOnDay}
                      </div>
                      <div className="text-[5px] font-black text-white/30 uppercase">
                        {dayTrips.length} Logs
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </motion.section>
      </div>

      {/* Spacer to prevent overlap with docked summary */}
      <div className="h-40" />

      {/* Docked Summary Folder Section */}
      <div className="fixed bottom-0 inset-x-0 z-40 px-3 pb-6">
        <motion.section 
          initial={{ y: 20 }}
          animate={{ y: 0 }}
          className="glass bg-[#0d1f1f]/95 backdrop-blur-2xl border border-white/5 rounded-[28px] p-4 space-y-3 shadow-2xl relative overflow-hidden group max-w-sm mx-auto"
        >
          <div className="absolute top-0 right-0 p-3 opacity-5 pointer-events-none group-hover:scale-110 transition-transform duration-700">
            <DollarSign className="w-12 h-12 -rotate-12" />
          </div>
          
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-2 px-1">
              <h3 className="text-[8px] font-black uppercase tracking-[0.2em] text-white/20 flex items-center gap-1.5">
                <div className="w-1 h-1 rounded-full bg-brand" />
                Statement summary
              </h3>
              <div className="text-[6px] font-bold text-white/10 px-1.5 py-0.5 bg-white/5 rounded-full border border-white/5">
                {customer.name}
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="glass bg-white/5 border border-white/5 rounded-xl p-2.5 flex items-center justify-between">
                <div>
                  <p className="text-[6px] font-black uppercase tracking-widest text-white/20">Bill</p>
                  <p className="text-xs font-black text-white">৳{totalCharge.toLocaleString()}</p>
                </div>
                <div className="text-[7px] font-bold text-brand bg-brand/10 px-1.5 py-0.5 rounded-md">
                  {trips.length}
                </div>
              </div>
              <div className="glass bg-brand/5 border border-brand/10 rounded-xl p-2.5 flex items-center justify-between">
                <div>
                  <p className="text-[6px] font-black uppercase tracking-widest text-brand/30">Paid</p>
                  <p className="text-xs font-black text-brand">৳{totalPaid.toLocaleString()}</p>
                </div>
                <div className="w-5 h-5 rounded-lg bg-brand/10 flex items-center justify-center">
                  <CheckCircle2 className="w-3 h-3 text-brand" />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                 <p className="text-[6px] font-black uppercase tracking-widest text-white/20">Due</p>
                 <div className="text-base font-black font-display text-rose-500">৳{due.toLocaleString()}</div>
              </div>
              <div className="h-1 w-16 bg-white/10 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${totalCharge > 0 ? (totalPaid / totalCharge) * 100 : 0}%` }}
                  className="h-full bg-brand shadow-[0_0_8px_rgba(74,222,128,0.5)]"
                />
              </div>
            </div>
          </div>
        </motion.section>
      </div>

      <AnimatePresence>
        {(selectedDate || editingTrip) && (
          <TripEntryModal 
            customer={customer}
            date={selectedDate || (editingTrip ? new Date(editingTrip.date) : new Date())}
            existingTrips={trips.filter(t => isSameDay(parseISO(t.date), selectedDate || (editingTrip ? new Date(editingTrip.date) : new Date())))}
            onClose={() => {
              setSelectedDate(null);
              setEditingTrip(null);
            }}
            lang={lang}
            tripToEdit={editingTrip || undefined}
          />
        )}
      </AnimatePresence>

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
                <h2 className="text-xl font-black uppercase tracking-tight">Statement History</h2>
                <button 
                  onClick={() => setShowingHistory(false)}
                  className="p-3 bg-white/5 rounded-full"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex p-1 bg-white/5 rounded-2xl gap-1 mb-4">
                {(['day', 'week', 'month', 'custom', 'all'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setHistoryFilter(f)}
                    className={cn(
                      "flex-1 py-2 text-[8px] font-black uppercase tracking-widest rounded-xl transition-all",
                      historyFilter === f ? "bg-brand text-black shadow-lg shadow-brand/20" : "text-white/20 hover:text-white/40"
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>

              {historyFilter === 'custom' && (
                <div className="grid grid-cols-2 gap-4 mb-4 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="space-y-1">
                    <label className="text-[7px] font-black uppercase tracking-widest text-white/20 ml-1">From</label>
                    <input 
                      type="date" 
                      value={startDate} 
                      onChange={e => setStartDate(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-brand/40" 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[7px] font-black uppercase tracking-widest text-white/20 ml-1">To</label>
                    <input 
                      type="date" 
                      value={endDate} 
                      onChange={e => setEndDate(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-brand/40" 
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-6 pb-48">
              <div className="space-y-8">
                {Object.entries(groupedHistory).map(([date, group]) => (
                  <div key={date} className="space-y-4">
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-3">
                        <div className="h-px flex-1 bg-white/10" />
                        <div className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 bg-white/5 px-4 py-1.5 rounded-full border border-white/10 shadow-lg">
                          {format(new Date(date), 'MMMM dd, yyyy')}
                        </div>
                        <div className="h-px flex-1 bg-white/10" />
                      </div>
                      <div className="flex justify-center gap-4">
                        <div className="text-[8px] font-bold text-brand uppercase tracking-tighter">
                          Bills: ৳{group.bills.toLocaleString()}
                        </div>
                        <div className="text-[8px] font-bold text-white/40 uppercase tracking-tighter">
                          Paid: ৳{group.total.toLocaleString()}
                        </div>
                        <div className="text-[8px] font-bold text-brand/60 uppercase tracking-tighter">
                          {group.trips.length} Logs
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      {group.trips.map((trip) => {
                        let timer: any;
                        return (
                          <motion.div
                            key={trip.id}
                            onPointerDown={() => {
                              timer = setTimeout(() => {
                                setEditingTrip(trip);
                                setShowingHistory(false);
                              }, 600); // 600ms for long press
                            }}
                            onPointerUp={() => clearTimeout(timer)}
                            onPointerLeave={() => clearTimeout(timer)}
                            onClick={() => {
                              if (timer) clearTimeout(timer);
                              setSelectedDate(new Date(trip.date));
                              setShowingHistory(false);
                            }}
                            className="glass bg-white/5 border border-white/10 rounded-[28px] p-5 flex items-center justify-between active:scale-[0.98] transition-all hover:bg-white/[0.08]"
                          >
                          <div className="flex items-center gap-4 flex-1">
                            <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 text-brand shadow-inner">
                              <Car className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="text-[11px] font-black uppercase text-white tracking-widest mb-1 flex items-center gap-2">
                                {trip.destination}
                                {trip.createdAt && (
                                  <span className="text-[7px] font-bold text-brand/60 px-1.5 py-0.5 bg-brand/10 rounded-md">
                                    {format(new Date(trip.createdAt.seconds * 1000), 'hh:mm a')}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                {trip.distance && (
                                  <div className="flex items-center gap-1">
                                    <MapPin className="w-2 h-2 text-white/20" />
                                    <span className="text-[9px] font-bold text-white/40">{trip.distance} km</span>
                                  </div>
                                )}
                                {trip.duration && (
                                  <div className="flex items-center gap-1">
                                    <Clock className="w-2 h-2 text-white/20" />
                                    <span className="text-[9px] font-bold text-white/40">{trip.duration}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-base font-black text-white tracking-tightest">৳{trip.totalCharge.toLocaleString()}</div>
                            <div className="text-[8px] font-black uppercase tracking-tight text-brand/40 mt-1">
                              ৳{trip.paidAmount.toLocaleString()} Rec.
                            </div>
                          </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {Object.keys(groupedHistory).length === 0 && (
                <div className="py-20 text-center">
                  <History className="w-12 h-12 text-white/5 mx-auto mb-4" />
                  <p className="text-[10px] font-black uppercase tracking-widest text-white/10">No trips found</p>
                </div>
              )}
            </div>

            <div className="absolute bottom-0 inset-x-0 glass bg-slate-950 px-6 py-4 pb-8 border-t border-white/10 shadow-[0_-20px_40px_rgba(0,0,0,0.5)]">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <p className="text-[7px] font-black uppercase tracking-widest text-white/20">Summary Balance</p>
                  <div className="text-2xl font-black text-white tracking-tighter">৳{historyStats.total.toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-black text-brand">৳{historyStats.paid.toLocaleString()} Received</p>
                  <p className="text-[6px] font-black uppercase tracking-widest text-white/10">{filteredTrips.length} Total Logs</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function TripEntryModal({ customer, date, existingTrips, onClose, lang, tripToEdit }: { 
  customer: Customer, 
  date: Date, 
  existingTrips: Trip[], 
  onClose: () => void,
  lang: string,
  tripToEdit?: Trip
}) {
  const t = TRANSLATIONS[lang] as any;
  const [dest, setDest] = useState(tripToEdit?.destination || '');
  const [dist, setDist] = useState(tripToEdit?.distance || '0');
  const [dur, setDur] = useState(tripToEdit?.duration || '0');
  const [charge, setCharge] = useState(tripToEdit?.totalCharge.toString() || '0');
  const [paid, setPaid] = useState(tripToEdit?.paidAmount.toString() || '0');
  const [loading, setLoading] = useState(false);

  const clearIfZero = (val: string, setter: (v: string) => void) => {
    if (val === '0') setter('');
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    if (e.target.value === '0') {
      e.target.select(); // Select it so it gets replaced on type
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dest || !charge) return;
    setLoading(true);
    try {
      if (tripToEdit) {
        await updateDoc(doc(db, 'rental_trips', tripToEdit.id), {
          destination: dest,
          distance: dist,
          duration: dur,
          totalCharge: Number(charge),
          paidAmount: Number(paid || 0),
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'rental_trips'), {
          customerId: customer.id,
          destination: dest,
          distance: dist,
          duration: dur,
          totalCharge: Number(charge),
          paidAmount: Number(paid || 0),
          date: format(date, 'yyyy-MM-dd'),
          userId: PUBLIC_USER_ID,
          createdAt: serverTimestamp()
        });
      }
      onClose();
    } catch (err) {
      handleFirestoreError(err, tripToEdit ? OperationType.UPDATE : OperationType.CREATE, 'rental_trips');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this trip?')) return;
    try {
      await deleteDoc(doc(db, 'rental_trips', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'rental_trips');
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/80 backdrop-blur-md"
    >
      <motion.div 
        initial={{ y: 100, scale: 0.9 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 100, scale: 0.9 }}
        className="w-full max-w-md glass bg-[#0a1a1d]/95 border border-white/10 rounded-[40px] p-8 space-y-8 shadow-[0_32px_128px_rgba(0,0,0,0.8)] relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 p-8 opacity-5">
          <Car className="w-24 h-24 text-brand -rotate-12" />
        </div>

        <div className="flex items-center justify-between relative">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 rounded-2xl bg-brand/20 flex items-center justify-center text-brand">
               <Navigation className="w-6 h-6" />
             </div>
             <div>
               <h4 className="text-xl font-bold tracking-tight text-white/90">{format(date, 'MMMM dd, yyyy')}</h4>
               <p className="text-[10px] uppercase font-black tracking-widest text-white/20">
                 {tripToEdit ? 'Editing Trip Record' : `Trip Logs for ${customer.name}`}
               </p>
             </div>
          </div>
          <motion.button whileHover={{ rotate: 90 }} whileTap={{ scale: 0.9 }} onClick={onClose} className="p-2 hover:bg-white/10 rounded-full">
            <X className="w-6 h-6 text-white/40" />
          </motion.button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 relative">
          <div className="grid gap-4">
            <div className="space-y-2">
               <label className="text-[9px] font-black uppercase tracking-widest text-white/20 ml-2">Destination</label>
               <input 
                 autoFocus
                 type="text" 
                 placeholder="Ex: Place" 
                 value={dest} 
                 onChange={e => setDest(e.target.value)} 
                 className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm outline-none focus:border-brand/40 focus:bg-white/[0.08]" 
               />
            </div>
            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                 <label className="text-[9px] font-black uppercase tracking-widest text-white/20 ml-2">Distance (KM)</label>
                 <input 
                   type="text" 
                   placeholder="0" 
                   value={dist} 
                   onFocus={handleFocus}
                   onChange={e => setDist(e.target.value)} 
                   className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm outline-none focus:border-brand/40 focus:bg-white/[0.08]" 
                 />
               </div>
               <div className="space-y-2">
                 <label className="text-[9px] font-black uppercase tracking-widest text-white/20 ml-2">Duration</label>
                 <input 
                  type="text" 
                  placeholder="0" 
                  value={dur} 
                  onFocus={handleFocus}
                  onChange={e => setDur(e.target.value)} 
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm outline-none focus:border-brand/40 focus:bg-white/[0.08]" 
                 />
               </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                 <label className="text-[9px] font-black uppercase tracking-widest text-white/20 ml-2">Bill Amount (৳)</label>
                 <input 
                   type="number" 
                   placeholder="0" 
                   value={charge} 
                   onFocus={handleFocus}
                   onChange={e => setCharge(e.target.value)} 
                   className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm outline-none focus:border-brand/40 focus:bg-white/10" 
                 />
               </div>
               <div className="space-y-2">
                 <label className="text-[9px] font-black uppercase tracking-widest text-white/20 ml-2">Paid Now (৳)</label>
                 <input 
                   type="number" 
                   placeholder="0" 
                   value={paid} 
                   onFocus={handleFocus}
                   onChange={e => setPaid(e.target.value)} 
                   className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm outline-none focus:border-brand/40 focus:bg-white/10" 
                 />
               </div>
            </div>
          </div>

          <motion.button 
            whileHover={{ scale: 1.01 }} 
            whileTap={{ scale: 0.98 }} 
            disabled={loading}
            className="w-full py-5 bg-brand text-black font-black uppercase tracking-widest rounded-2xl shadow-xl shadow-brand/20 flex items-center justify-center gap-2"
          >
            {loading ? (
              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full" />
            ) : (
              <>
                <Save className="w-5 h-5" /> 
                {tripToEdit ? 'Update Trip Log' : 'Add Trip Log'}
              </>
            )}
          </motion.button>
        </form>

        {existingTrips.length > 0 && (
          <div className="pt-6 border-t border-white/10 space-y-3 max-h-[200px] overflow-y-auto">
             <h5 className="text-[9px] font-black uppercase tracking-[0.2em] text-white/20 ml-2">Today's Settlements</h5>
             {existingTrips.map(trip => (
               <div key={trip.id} className="glass bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex justify-between items-center group">
                 <div>
                   <p className="text-sm font-bold">{trip.destination}</p>
                   <p className="text-[8px] font-black uppercase tracking-widest text-brand mt-0.5">৳{trip.totalCharge.toLocaleString()}</p>
                 </div>
                  <button 
                    onClick={() => handleDelete(trip.id)} 
                    className="p-2 text-white/40 hover:text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
               </div>
             ))}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
