import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { Plus, Trash2, Edit3, Save, X, Tractor as TractorIcon, Calendar, Gauge } from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface Tractor {
  id: string;
  name: string;
  model: string;
  plateNumber: string;
  hourlyRate: number;
  purchaseDate: string;
}

export default function Tractors() {
  const [tractors, setTractors] = useState<Tractor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    model: '',
    plateNumber: '',
    hourlyRate: 0,
    purchaseDate: '',
  });

  const fetchTractors = async () => {
    if (!auth.currentUser) return;
    try {
      const q = query(collection(db, 'tractors'), where('ownerId', '==', auth.currentUser.uid));
      const snap = await getDocs(q);
      setTractors(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Tractor)));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'tractors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTractors();
  }, []);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    try {
      if (editingId) {
        await updateDoc(doc(db, 'tractors', editingId), {
          ...formData,
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, 'tractors'), {
          ...formData,
          ownerId: auth.currentUser.uid,
          createdAt: serverTimestamp(),
        });
      }
      setShowAddForm(false);
      setEditingId(null);
      setFormData({ name: '', model: '', plateNumber: '', hourlyRate: 0, purchaseDate: '' });
      fetchTractors();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'tractors');
    }
  };

  const handleEdit = (tractor: Tractor) => {
    setEditingId(tractor.id);
    setFormData({
      name: tractor.name,
      model: tractor.model,
      plateNumber: tractor.plateNumber,
      hourlyRate: tractor.hourlyRate,
      purchaseDate: tractor.purchaseDate,
    });
    setShowAddForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this tractor?')) return;
    try {
      await deleteDoc(doc(db, 'tractors', id));
      fetchTractors();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'tractors');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Tractor Inventory</h2>
          <p className="text-slate-500">Manage your fleet and set hourly rental rates.</p>
        </div>
        <button
          onClick={() => { setShowAddForm(!showAddForm); setEditingId(null); }}
          className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-xl font-semibold transition-all"
        >
          {showAddForm ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
          {showAddForm ? 'Cancel' : 'Add Tractor'}
        </button>
      </div>

      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleSubmit} className="bg-white border border-border p-6 rounded-2xl shadow-sm space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Tractor Name</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Mahindra 575 DI"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-border focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Model / Year</label>
                  <input
                    type="text"
                    placeholder="e.g. 2023"
                    value={formData.model}
                    onChange={e => setFormData({ ...formData, model: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-border focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Plate Number</label>
                  <input
                    type="text"
                    placeholder="e.g. TN 30 AX 1234"
                    value={formData.plateNumber}
                    onChange={e => setFormData({ ...formData, plateNumber: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-border focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Hourly Rate (₹)</label>
                  <input
                    required
                    type="number"
                    value={formData.hourlyRate}
                    onChange={e => setFormData({ ...formData, hourlyRate: Number(e.target.value) })}
                    className="w-full px-4 py-2 rounded-lg border border-border focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>
              </div>
              <div className="flex gap-4 pt-2">
                <button
                  type="submit"
                  className="flex-1 flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white py-2 rounded-lg font-bold transition-all"
                >
                  <Save className="w-5 h-5" />
                  {editingId ? 'Update Information' : 'Save Tractor'}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {loading ? (
        <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tractors.map(tractor => (
            <motion.div
              layout
              key={tractor.id}
              className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all group"
            >
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center border border-border group-hover:bg-primary/10 transition-colors">
                    <TractorIcon className="w-6 h-6 text-slate-400 group-hover:text-primary" />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleEdit(tractor)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(tractor.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h3 className="text-lg font-bold mb-1">{tractor.name}</h3>
                <div className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-4">{tractor.plateNumber || 'No Plate Info'}</div>

                <div className="space-y-3 pt-4 border-t border-slate-50">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500 flex items-center gap-2"><Gauge className="w-4 h-4" /> Hourly Rate</span>
                    <span className="font-bold text-primary">{formatCurrency(tractor.hourlyRate)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500 flex items-center gap-2"><Calendar className="w-4 h-4" /> Model</span>
                    <span className="font-medium">{tractor.model || 'N/A'}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
          {tractors.length === 0 && !showAddForm && (
            <div className="col-span-full py-20 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-border rounded-3xl">
               <TractorIcon className="w-12 h-12 mb-4 opacity-20" />
               <p>No tractors added yet. Click "Add Tractor" to start.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
