import { useCallback, useEffect, useState } from 'react';
import {
  CalendarCheck,
  Clock,
  LayoutGrid,
  RefreshCw,
  RotateCcw,
  Users,
  UtensilsCrossed
} from 'lucide-react';
import { api, getTodayDate } from './api';
import type { Analytics, Reservation, RestaurantTable, WaitlistEntry } from './types';
import { FloorPlan } from './components/FloorPlan';
import { ReservationsPanel } from './components/ReservationsPanel';
import { WaitlistPanel } from './components/WaitlistPanel';
import { GuestPortal } from './components/GuestPortal';

type AppMode = 'host' | 'guest';
type HostTab = 'floor' | 'reservations' | 'waitlist';

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error';
}

export function App() {
  const [mode, setMode] = useState<AppMode>('host');
  const [hostTab, setHostTab] = useState<HostTab>('floor');
  const [selectedDate, setSelectedDate] = useState(getTodayDate());
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [clock, setClock] = useState(() => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

  useEffect(() => {
    const t = setInterval(() => {
      setClock(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 15000);
    return () => clearInterval(t);
  }, []);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const [tbls, resv, wait, stats] = await Promise.all([
        api.getTables(),
        api.getReservations({ date: selectedDate }),
        api.getWaitlist(),
        api.getAnalytics(selectedDate)
      ]);
      setTables(tbls);
      setReservations(resv);
      setWaitlist(wait);
      setAnalytics(stats);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load restaurant data', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, notify]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleResetDemo = async () => {
    try {
      await api.resetDemo();
      setSelectedDate(getTodayDate());
      notify('Demo data reset to fresh shift state.', 'success');
      refreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to reset demo', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white leading-none">
                TableFlow
              </h1>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Reservations & Floor Operations
              </p>
            </div>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1">
            <button
              onClick={() => setMode('host')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                mode === 'host'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Host Console
            </button>
            <button
              onClick={() => setMode('guest')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                mode === 'guest'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Guest Booking Portal
            </button>
          </div>

          <div className="hidden md:flex items-center gap-2">
            <span className="text-xs text-slate-400 bg-slate-900 border border-slate-800 px-2.5 py-1.5 rounded-lg">
              {clock}
            </span>
            <button
              onClick={refreshAll}
              title="Refresh data"
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleResetDemo}
              title="Reset Demo Data"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-300 hover:border-slate-700 text-xs transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {loading ? (
          <div className="py-20 text-center text-slate-400 text-sm">Loading TableFlow...</div>
        ) : mode === 'guest' ? (
          <GuestPortal onBooked={refreshAll} onNotify={notify} />
        ) : (
          <>
            {/* KPI Strip */}
            {analytics && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Available Tables</span>
                    <LayoutGrid className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-white">{analytics.availableTables}</span>
                    <span className="text-xs text-slate-400">of {analytics.totalTables} tables</span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Floor Occupancy</span>
                    <Users className="w-4 h-4 text-rose-400" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-white">{analytics.occupancyRate}%</span>
                    <span className="text-xs text-slate-400">
                      {analytics.occupiedCapacity}/{analytics.totalCapacity} seats active
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Upcoming Bookings</span>
                    <CalendarCheck className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-white">{analytics.upcomingReservations}</span>
                    <span className="text-xs text-slate-400">{analytics.totalCoversBooked} covers today</span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Active Waitlist</span>
                    <Clock className="w-4 h-4 text-sky-400" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-white">{analytics.activeWaitlist}</span>
                    <span className="text-xs text-slate-400">
                      {analytics.activeWaitlist > 0 ? `~${analytics.avgWaitMins} min avg` : 'No wait'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Zone Utilization Bar */}
            {analytics && (
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 flex flex-wrap items-center gap-4">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Zone Load
                </span>
                <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {analytics.zoneBreakdown.map((z) => (
                    <div key={z.zone} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-300 font-medium">{z.zone}</span>
                        <span className="text-slate-400">
                          {z.occupied}/{z.total} occupied
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full transition-all"
                          style={{ width: `${z.occupancyPct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Host Tabs */}
            <div className="border-b border-slate-800 flex items-center gap-1">
              <button
                onClick={() => setHostTab('floor')}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                  hostTab === 'floor'
                    ? 'border-amber-500 text-amber-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Floor Plan ({tables.length})
              </button>
              <button
                onClick={() => setHostTab('reservations')}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                  hostTab === 'reservations'
                    ? 'border-amber-500 text-amber-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Reservations ({reservations.length})
              </button>
              <button
                onClick={() => setHostTab('waitlist')}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                  hostTab === 'waitlist'
                    ? 'border-amber-500 text-amber-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Walk-in Waitlist ({waitlist.length})
              </button>
            </div>

            {/* Tab Content */}
            {hostTab === 'floor' && (
              <FloorPlan tables={tables} onRefresh={refreshAll} onNotify={notify} />
            )}
            {hostTab === 'reservations' && (
              <ReservationsPanel
                reservations={reservations}
                selectedDate={selectedDate}
                onDateChange={setSelectedDate}
                onRefresh={refreshAll}
                onNotify={notify}
              />
            )}
            {hostTab === 'waitlist' && (
              <WaitlistPanel waitlist={waitlist} onRefresh={refreshAll} onNotify={notify} />
            )}
          </>
        )}
      </main>

      {/* Toasts */}
      <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2.5 rounded-xl border text-xs font-medium shadow-xl backdrop-blur-md ${
              t.type === 'error'
                ? 'bg-rose-950/90 border-rose-500/40 text-rose-200'
                : 'bg-slate-900/95 border-emerald-500/40 text-emerald-200'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
