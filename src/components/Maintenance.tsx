import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { Plus, Wrench, AlertTriangle, Calendar, IndianRupee, X, Save, Settings } from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';

export default function Maintenance() {
  const [logs, setLogs] = useState<any[]>([]);
  const [tractors, setTractors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [formData, setFormData] = useState({
    tractorId: '',
    type: 'service',
    date: format(new Date(), 'yyyy-MM-dd'),
    cost: 0,
    description: '',
    nextServiceDue: '',
  });

  const fetchData = async () => {
    if (!auth.currentUser) return;
    try {
      const ownerId = auth.currentUser.uid;
      const [lSnap, tSnap] = await Promise.all([
        getDocs(query(collection(db, 'maintenance'), where('ownerId', '==', ownerId), orderBy('date', 'desc'))),
        getDocs(query(collection(db, 'tractors'), where('ownerId', '==', ownerId)))
      ]);
      setLogs(lSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setTractors(tSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    try {
      await addDoc(collection(db, 'maintenance'), {
        ...formData,
        ownerId: auth.currentUser.uid,
        createdAt: serverTimestamp(),
      });
      setShowForm(false);
      setFormData({ tractorId: '', type: 'service', date: format(new Date(), 'yyyy-MM-dd'), cost: 0, description: '', nextServiceDue: '' });
      fetchData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'maintenance');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Maintenance Tracker</h2>
          <p className="text-slate-500">Log oil changes, repairs, and service schedules.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-slate-900 hover:bg-black text-white px-4 py-2 rounded-xl font-semibold transition-all"
        >
          {showForm ? <X className="w-5 h-5" /> : <Settings className="w-5 h-5" />}
          {showForm ? 'Cancel' : 'Log Maintenance'}
        </button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <form onSubmit={handleSubmit} className="bg-white border border-border p-6 rounded-2xl shadow-sm space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Tractor</label>
                  <select
                    required
                    value={formData.tractorId}
                    onChange={e => setFormData({ ...formData, tractorId: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-border bg-slate-50 outline-none"
                  >
                    <option value="">- Choose -</option>
                    {tractors.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Type</label>
                  <select
                    value={formData.type}
                    onChange={e => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-border bg-slate-50 outline-none"
                  >
                    <option value="service">General Service</option>
                    <option value="oil">Oil Change</option>
                    <option value="tyre">Tyre Change</option>
                    <option value="battery">Battery/Electrical</option>
                    <option value="repair">Major Repair</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Date</label>
                  <input
                    required
                    type="date"
                    value={formData.date}
                    onChange={e => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-border bg-slate-50 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Cost (₹)</label>
                  <input
                    required
                    type="number"
                    value={formData.cost}
                    onChange={e => setFormData({ ...formData, cost: Number(e.target.value) })}
                    className="w-full px-4 py-2 rounded-lg border border-border bg-slate-50 outline-none"
                  />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Description / Notes</label>
                  <input
                    type="text"
                    placeholder="e.g. Engine oil replaced, filter cleaned"
                    value={formData.description}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-border bg-slate-50 outline-none"
                  />
                </div>
              </div>
              <button type="submit" className="w-full bg-primary text-white font-bold py-3 rounded-xl hover:bg-primary-dark transition-all flex items-center justify-center gap-2">
                <Save className="w-5 h-5" /> Save Record
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-4">
        {loading ? (
            <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
        ) : (
          logs.map(log => {
            const tractor = tractors.find(t => t.id === log.tractorId);
            return (
              <div key={log.id} className="bg-white border border-border p-5 rounded-2xl flex items-start gap-4 hover:shadow-sm transition-all">
                <div className={cn(
                  "w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border border-border",
                  log.type === 'repair' ? "bg-red-50 text-red-500" : "bg-blue-50 text-blue-500"
                )}>
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between mb-1">
                    <div>
                      <h4 className="font-bold text-slate-900">{log.type.toUpperCase()} - {tractor?.name}</h4>
                      <p className="text-sm text-slate-500">{log.description || 'No notes provided'}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-slate-900">{formatCurrency(log.cost)}</div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{format(new Date(log.date), 'dd MMM yyyy')}</div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
