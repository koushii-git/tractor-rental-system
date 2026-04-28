import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { Plus, UserRound, Phone, Wallet, X, Save, Trash2 } from 'lucide-react';
import { formatCurrency } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function Drivers() {
  const [drivers, setDrivers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    hourlyRate: 0,
  });

  const fetchData = async () => {
    if (!auth.currentUser) return;
    try {
      const q = query(collection(db, 'drivers'), where('ownerId', '==', auth.currentUser.uid));
      const snap = await getDocs(q);
      setDrivers(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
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
      await addDoc(collection(db, 'drivers'), {
        ...formData,
        ownerId: auth.currentUser.uid,
        createdAt: serverTimestamp(),
      });
      setShowForm(false);
      setFormData({ name: '', mobile: '', hourlyRate: 0 });
      fetchData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'drivers');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Remove driver?')) return;
    try {
      await deleteDoc(doc(db, 'drivers', id));
      fetchData();
    } catch (err) {
       handleFirestoreError(err, OperationType.DELETE, 'drivers');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Driver Management</h2>
          <p className="text-slate-500">Register drivers and track their labor rates.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-xl font-semibold transition-all"
        >
          {showForm ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
          {showForm ? 'Cancel' : 'Register Driver'}
        </button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleSubmit} className="bg-white border border-border p-6 rounded-2xl shadow-sm space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Driver Name</label>
                  <input
                    required
                    type="text"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Mobile Number</label>
                  <input
                    required
                    type="tel"
                    value={formData.mobile}
                    onChange={e => setFormData({ ...formData, mobile: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Hourly Pay (₹)</label>
                  <input
                    required
                    type="number"
                    value={formData.hourlyRate}
                    onChange={e => setFormData({ ...formData, hourlyRate: Number(e.target.value) })}
                    className="w-full px-4 py-2 rounded-lg border border-border outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
              <button type="submit" className="flex items-center gap-2 bg-slate-900 text-white px-6 py-2 rounded-xl font-bold hover:bg-slate-800 transition-all">
                <Save className="w-5 h-5" /> Add Driver
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
            <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
        ) : (
          drivers.map(driver => (
            <div key={driver.id} className="bg-white border border-border rounded-2xl p-6 flex items-center justify-between hover:shadow-md transition-all">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center border border-border">
                  <UserRound className="w-6 h-6 text-slate-400" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900">{driver.name}</h4>
                  <p className="text-sm text-slate-500 flex items-center gap-2"><Phone className="w-4 h-4" /> {driver.mobile}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className="text-xs font-bold text-primary uppercase bg-primary/10 px-2 py-1 rounded-md">{formatCurrency(driver.hourlyRate)}/HR</div>
                <button onClick={() => handleDelete(driver.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
        {drivers.length === 0 && !loading && (
          <div className="col-span-full py-12 text-center text-slate-400 italic bg-white border border-dashed border-border rounded-2xl">No drivers registered yet.</div>
        )}
      </div>
    </div>
  );
}
