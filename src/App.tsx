/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, db } from './lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Tractors from './components/Tractors';
import Customers from './components/Customers';
import Rentals from './components/Rentals';
import Maintenance from './components/Maintenance';
import Drivers from './components/Drivers';
import Loader from './components/ui/Loader';
import { Layout } from './components/Layout';

type View = 'dashboard' | 'tractors' | 'customers' | 'rentals' | 'maintenance' | 'drivers';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>('dashboard');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return <Loader />;
  }

  if (!user) {
    return <Login />;
  }

  const renderView = () => {
    switch (view) {
      case 'dashboard': return <Dashboard setView={setView} />;
      case 'tractors': return <Tractors />;
      case 'customers': return <Customers />;
      case 'rentals': return <Rentals />;
      case 'maintenance': return <Maintenance />;
      case 'drivers': return <Drivers />;
      default: return <Dashboard setView={setView} />;
    }
  };

  return (
    <Layout currentView={view} onViewChange={setView}>
      {renderView()}
    </Layout>
  );
}
