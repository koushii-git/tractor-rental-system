import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  updateDoc, 
  doc, 
  serverTimestamp, 
  Timestamp,
  orderBy 
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { 
  Plus, 
  Play, 
  Square, 
  Receipt, 
  Clock, 
  CheckCircle2, 
  User, 
  Trash2, 
  Pause,
  Download,
  AlertCircle,
  X
} from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';
import { format, differenceInMinutes, addMinutes } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';

interface Rental {
  id: string;
  tractorId: string;
  customerId: string;
  driverId?: string;
  startTime: Timestamp;
  endTime?: Timestamp;
  status: 'ongoing' | 'completed';
  totalAmount?: number;
  purpose: string;
  isPaid: boolean;
  ratePerHour: number;
}

export default function Rentals() {
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [tractors, setTractors] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    tractorId: '',
    customerId: '',
    driverId: '',
    purpose: '',
    ratePerHour: 0
  });

  const fetchData = async () => {
    if (!auth.currentUser) return;
    try {
      const ownerId = auth.currentUser.uid;
      const [rSnap, tSnap, cSnap, dSnap] = await Promise.all([
        getDocs(query(collection(db, 'rentals'), where('ownerId', '==', ownerId), orderBy('startTime', 'desc'))),
        getDocs(query(collection(db, 'tractors'), where('ownerId', '==', ownerId))),
        getDocs(query(collection(db, 'customers'), where('ownerId', '==', ownerId))),
        getDocs(query(collection(db, 'drivers'), where('ownerId', '==', ownerId)))
      ]);

      setRentals(rSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Rental)));
      setTractors(tSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setCustomers(cSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setDrivers(dSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      console.error(err);
      // handleFirestoreError(err, OperationType.LIST, 'rentals');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleStartRental = async (e: any) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    try {
      const selectedTractor = tractors.find(t => t.id === formData.tractorId);
      await addDoc(collection(db, 'rentals'), {
        ...formData,
        ratePerHour: selectedTractor?.hourlyRate || 0,
        ownerId: auth.currentUser.uid,
        startTime: serverTimestamp(),
        status: 'ongoing',
        isPaid: false,
        createdAt: serverTimestamp(),
      });
      setShowAddForm(false);
      setFormData({ tractorId: '', customerId: '', driverId: '', purpose: '', ratePerHour: 0 });
      fetchData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'rentals');
    }
  };

  const handleStopRental = async (rental: Rental) => {
    if (!confirm('Stop timer and generate bill?')) return;
    
    try {
      const endTime = new Date();
      const startTime = rental.startTime.toDate();
      const minutes = differenceInMinutes(endTime, startTime);
      const hours = minutes / 60;
      const amount = Math.round(hours * rental.ratePerHour);

      await updateDoc(doc(db, 'rentals', rental.id), {
        endTime: serverTimestamp(),
        status: 'completed',
        durationHours: hours,
        totalAmount: Math.max(amount, 0), // At least 0
        updatedAt: serverTimestamp(),
      });
      
      // Update customer pending amount
      const customerRef = doc(db, 'customers', rental.customerId);
      const customer = customers.find(c => c.id === rental.customerId);
      if (customer) {
        await updateDoc(customerRef, {
          totalPendingAmount: (customer.totalPendingAmount || 0) + amount
        });
      }

      fetchData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'rentals');
    }
  };

  const handleTogglePaid = async (rental: Rental) => {
    try {
      await updateDoc(doc(db, 'rentals', rental.id), {
        isPaid: !rental.isPaid
      });
      
      // Also update customer pending amount
      const amountDiff = rental.isPaid ? (rental.totalAmount || 0) : -(rental.totalAmount || 0);
      const customerRef = doc(db, 'customers', rental.customerId);
      const customer = customers.find(c => c.id === rental.customerId);
      if (customer) {
        await updateDoc(customerRef, {
          totalPendingAmount: (customer.totalPendingAmount || 0) + amountDiff
        });
      }
      
      fetchData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'rentals');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Rental Log</h2>
          <p className="text-slate-500">Track ongoing work times and auto-calculate bills.</p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-xl font-semibold transition-all shadow-sm"
        >
          {showAddForm ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
          {showAddForm ? 'Cancel' : 'Start New Work'}
        </button>
      </div>

      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white border-2 border-primary border-dashed p-6 rounded-3xl shadow-lg"
          >
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><Play className="w-5 h-5 text-primary" /> Start Timer</h3>
            <form onSubmit={handleStartRental} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Select Tractor</label>
                <select
                  required
                  value={formData.tractorId}
                  onChange={e => setFormData({ ...formData, tractorId: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-border bg-slate-50 outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">- Choose -</option>
                  {tractors.map(t => <option key={t.id} value={t.id}>{t.name} ({formatCurrency(t.hourlyRate)})</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Select Customer</label>
                <select
                  required
                  value={formData.customerId}
                  onChange={e => setFormData({ ...formData, customerId: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-border bg-slate-50 outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">- Choose -</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Select Driver</label>
                <select
                  value={formData.driverId}
                  onChange={e => setFormData({ ...formData, driverId: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-border bg-slate-50 outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Self / Others</option>
                  {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Purpose of work</label>
                <input
                  type="text"
                  placeholder="e.g. 9-Tyne Cultivator"
                  value={formData.purpose}
                  onChange={e => setFormData({ ...formData, purpose: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-border bg-slate-50 outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="lg:col-span-4 mt-2">
                <button type="submit" className="w-full bg-slate-900 text-white font-bold py-3 rounded-xl hover:bg-slate-800 transition-all flex items-center justify-center gap-2">
                  <Clock className="w-5 h-5" /> Start Job Timer
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
        ) : (
          rentals.map(rental => {
            const tractor = tractors.find(t => t.id === rental.tractorId);
            const customer = customers.find(c => c.id === rental.customerId);
            const isOngoing = rental.status === 'ongoing';

            return (
              <motion.div
                layout
                key={rental.id}
                className={cn(
                  "bg-white border rounded-2xl p-4 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm transition-all",
                  isOngoing ? "border-primary/30 bg-primary/5 ring-1 ring-primary/20" : "border-border"
                )}
              >
                <div className="flex-1 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center",
                      isOngoing ? "bg-primary text-white animate-pulse" : "bg-slate-100 text-slate-500"
                    )}>
                      {isOngoing ? <Clock className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                    </div>
                    <div>
                      <h4 className="font-bold text-lg">{customer?.name || 'Unknown Customer'}</h4>
                      <p className="text-xs text-slate-500 font-medium">{rental.purpose || 'General Work'} • {tractor?.name}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pl-12">
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Start</div>
                      <div className="text-sm font-semibold">{format(rental.startTime.toDate(), 'dd MMM, HH:mm')}</div>
                    </div>
                    {rental.endTime && (
                      <div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">End</div>
                        <div className="text-sm font-semibold">{format(rental.endTime.toDate(), 'dd MMM, HH:mm')}</div>
                      </div>
                    )}
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Rate</div>
                      <div className="text-sm font-semibold">{formatCurrency(rental.ratePerHour)}/hr</div>
                    </div>
                    {rental.totalAmount !== undefined && (
                      <div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Bill</div>
                        <div className="text-sm font-bold text-emerald-600 mono-value">{formatCurrency(rental.totalAmount)}</div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 md:ml-auto md:border-l border-border md:pl-6">
                  {isOngoing ? (
                    <button
                      onClick={() => handleStopRental(rental)}
                      className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-md"
                    >
                      <Square className="w-5 h-5 fill-current" /> Stop & Bill
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                       <button
                         onClick={() => handleTogglePaid(rental)}
                         className={cn(
                           "flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all border",
                           rental.isPaid 
                             ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                             : "bg-orange-50 text-orange-700 border-orange-200"
                         )}
                       >
                         {rental.isPaid ? 'Already Paid' : 'Mark as Paid'}
                       </button>
                       <button className="p-2 text-slate-400 hover:text-slate-900 border border-border rounded-lg" title="Download Invoice">
                          <Download className="w-4 h-4" />
                       </button>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })
        )}
        {rentals.length === 0 && !loading && (
          <div className="py-20 text-center text-slate-400 italic">No rental history found. Start your first job to generate bills.</div>
        )}
      </div>
    </div>
  );
}
