import { ReactNode } from 'react';
import { 
  LayoutDashboard, 
  Tractor, 
  Users, 
  Receipt, 
  Wrench, 
  UserRound, 
  LogOut,
  ChevronRight
} from 'lucide-react';
import { cn } from '../lib/utils';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { motion } from 'motion/react';

interface LayoutProps {
  children: ReactNode;
  currentView: string;
  onViewChange: (view: any) => void;
}

export function Layout({ children, currentView, onViewChange }: LayoutProps) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'rentals', label: 'Rentals', icon: Receipt },
    { id: 'tractors', label: 'Tractors', icon: Tractor },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'maintenance', label: 'Maintenance', icon: Wrench },
    { id: 'drivers', label: 'Drivers', icon: UserRound },
  ];

  return (
    <div className="min-h-screen bg-surface flex flex-col md:flex-row">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex w-64 bg-white border-r border-border flex-col p-4">
        <div className="flex items-center gap-3 px-2 mb-8">
          <Tractor className="w-8 h-8 text-primary" />
          <span className="text-xl font-bold tracking-tight">TractorBoss</span>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all group",
                currentView === item.id 
                  ? "bg-primary/10 text-primary" 
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              <div className="flex items-center gap-3">
                <item.icon className={cn("w-5 h-5", currentView === item.id ? "text-primary" : "text-slate-400 group-hover:text-slate-600")} />
                {item.label}
              </div>
              {currentView === item.id && <ChevronRight className="w-4 h-4" />}
            </button>
          ))}
        </nav>

        <div className="mt-auto pt-4 border-t border-border">
          <button
            onClick={() => signOut(auth)}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-red-600 transition-all"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Nav */}
      <header className="md:hidden bg-white border-b border-border p-4 sticky top-0 z-50">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Tractor className="w-6 h-6 text-primary" />
            <span className="text-lg font-bold">TractorBoss</span>
          </div>
          <button onClick={() => signOut(auth)} className="p-2 text-slate-500 hover:text-red-600">
             <LogOut className="w-5 h-5" />
          </button>
        </div>
        <div className="flex overflow-x-auto gap-2 no-scrollbar pb-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={cn(
                "whitespace-nowrap px-4 py-2 rounded-full text-xs font-semibold transition-all",
                currentView === item.id 
                  ? "bg-primary text-white" 
                  : "bg-slate-100 text-slate-600"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8">
        <motion.div
           key={currentView}
           initial={{ opacity: 0, x: 10 }}
           animate={{ opacity: 1, x: 0 }}
           transition={{ duration: 0.2 }}
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
}
