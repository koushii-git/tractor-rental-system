import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { 
  TrendingUp, 
  Wallet, 
  Activity, 
  AlertTriangle,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  Tractor as TractorIcon,
  Receipt
} from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';
import { format } from 'date-fns';

interface DashboardProps {
  setView: (view: any) => void;
}

export default function Dashboard({ setView }: DashboardProps) {
  const [stats, setStats] = useState({
    totalRevenue: 0,
    pendingPayments: 0,
    activeRentals: 0,
    maintenanceAlerts: 0,
  });
  const [recentRentals, setRecentRentals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      if (!auth.currentUser) return;
      
      try {
        const ownerId = auth.currentUser.uid;
        
        // Fetch stats
        const rentalsQuery = query(collection(db, 'rentals'), where('ownerId', '==', ownerId));
        const rentalsSnap = await getDocs(rentalsQuery);
        
        let totalRev = 0;
        let pending = 0;
        let active = 0;
        
        const rentalData = rentalsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        rentalData.forEach((r: any) => {
          if (r.status === 'ongoing') active++;
          if (r.totalAmount) {
            totalRev += r.totalAmount;
            if (!r.isPaid) pending += r.totalAmount;
          }
        });

        setStats({
          totalRevenue: totalRev,
          pendingPayments: pending,
          activeRentals: active,
          maintenanceAlerts: 0, // Mock for now
        });

        // Recent rentals
        const recentQuery = query(
          collection(db, 'rentals'), 
          where('ownerId', '==', ownerId),
          orderBy('startTime', 'desc'),
          limit(5)
        );
        const recentSnap = await getDocs(recentQuery);
        setRecentRentals(recentSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'dashboard_data');
      } finally {
        setLoading(false);
      }
    }
    
    fetchData();
  }, []);

  const statCards = [
    { title: 'Total Revenue', value: formatCurrency(stats.totalRevenue), icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50', view: 'rentals' },
    { title: 'Pending Payments', value: formatCurrency(stats.pendingPayments), icon: Wallet, color: 'text-orange-600', bg: 'bg-orange-50', view: 'customers' },
    { title: 'Active Rentals', value: stats.activeRentals, icon: Activity, color: 'text-blue-600', bg: 'bg-blue-50', view: 'rentals' },
    { title: 'Maintenance Due', value: stats.maintenanceAlerts, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50', view: 'maintenance' },
  ];

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
  );

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">System Overview</h2>
        <p className="text-slate-500">Welcome back! Here is what's happening with your tractors today.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <button
            key={i}
            onClick={() => setView(stat.view)}
            className="flex flex-col p-6 bg-white border border-border rounded-2xl text-left hover:shadow-md transition-all group"
          >
            <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110", stat.bg)}>
              <stat.icon className={cn("w-6 h-6", stat.color)} />
            </div>
            <span className="text-sm font-medium text-slate-500 uppercase tracking-wider">{stat.title}</span>
            <div className="flex items-end justify-between mt-1">
              <span className="text-2xl font-bold tracking-tight">{stat.value}</span>
              <ArrowUpRight className="w-5 h-5 text-slate-300 group-hover:text-primary transition-colors" />
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Activity */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Receipt className="w-5 h-5 text-primary" />
              Recent Rentals
            </h3>
            <button onClick={() => setView('rentals')} className="text-sm text-primary font-medium hover:underline">View all</button>
          </div>
          
          <div className="bg-white border border-border rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border bg-slate-50">
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Customer</th>
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {recentRentals.length > 0 ? recentRentals.map((rental) => (
                    <tr key={rental.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium">{format(rental.startTime.toDate(), 'dd MMM')}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{format(rental.startTime.toDate(), 'HH:mm')}</div>
                      </td>
                      <td className="px-4 py-4">
                         <div className="text-sm font-medium">Customer {rental.customerId.slice(-4)}</div>
                      </td>
                      <td className="px-4 py-4">
                        {rental.status === 'ongoing' ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-700">
                            <Clock className="w-3 h-3" />
                            Ongoing
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700">
                            <CheckCircle2 className="w-3 h-3" />
                            Completed
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-right">
                        <span className="text-sm font-bold mono-value">{formatCurrency(rental.totalAmount || 0)}</span>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={4} className="px-4 py-12 text-center text-slate-400 italic">No recent rentals found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Quick Actions / Tractors */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <TractorIcon className="w-5 h-5 text-primary" />
            Quick Actions
          </h3>
          <div className="space-y-3">
            <button 
              onClick={() => setView('rentals')}
              className="w-full flex items-center gap-4 p-4 bg-primary text-white rounded-xl font-bold shadow-sm hover:bg-primary-dark transition-all"
            >
              <Receipt className="w-6 h-6" />
              New Rental Entry
            </button>
            <button 
              onClick={() => setView('tractors')}
              className="w-full flex items-center gap-4 p-4 bg-white border border-border rounded-xl font-bold text-slate-700 hover:bg-slate-50 transition-all"
            >
              <TractorIcon className="w-6 h-6 text-primary" />
              Add New Tractor
            </button>
            <button 
              onClick={() => setView('maintenance')}
              className="w-full flex items-center gap-4 p-4 bg-white border border-border rounded-xl font-bold text-slate-700 hover:bg-slate-50 transition-all"
            >
              <AlertTriangle className="w-6 h-6 text-orange-500" />
              Log Maintenance
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
