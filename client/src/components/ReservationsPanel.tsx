import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Plus,
  Search,
  UserCheck,
  UserX,
  Users,
  X
} from 'lucide-react';
import type { Reservation, ReservationStatus, TimeSlotAvailability } from '../types';
import { api, getTodayDate } from '../api';

interface ReservationsPanelProps {
  reservations: Reservation[];
  selectedDate: string;
  onDateChange: (date: string) => void;
  onRefresh: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const STATUS_BADGE: Record<ReservationStatus, string> = {
  confirmed: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  seated: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  completed: 'bg-slate-700/40 text-slate-300 border-slate-600/40',
  cancelled: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  no_show: 'bg-purple-500/15 text-purple-300 border-purple-500/30'
};

export const ReservationsPanel: React.FC<ReservationsPanelProps> = ({
  reservations,
  selectedDate,
  onDateChange,
  onRefresh,
  onNotify
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ReservationStatus>('all');
  const [showNewModal, setShowNewModal] = useState(false);

  // New reservation form
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [partySize, setPartySize] = useState(2);
  const [bookDate, setBookDate] = useState(selectedDate || getTodayDate());
  const [zonePref, setZonePref] = useState('Any');
  const [timeSlot, setTimeSlot] = useState('');
  const [notes, setNotes] = useState('');
  const [slots, setSlots] = useState<TimeSlotAvailability[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!showNewModal) return;
    let active = true;
    setLoadingSlots(true);
    api
      .getAvailability(bookDate, partySize, zonePref)
      .then((res) => {
        if (!active) return;
        setSlots(res.slots);
        const firstAvailable = res.slots.find((s) => s.isAvailable);
        if (firstAvailable && (!timeSlot || !res.slots.find((s) => s.timeSlot === timeSlot && s.isAvailable))) {
          setTimeSlot(firstAvailable.timeSlot);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [showNewModal, bookDate, partySize, zonePref]);

  const filtered = reservations.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        r.guestName.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.guestPhone.includes(q)
      );
    }
    return true;
  });

  const handleStatusUpdate = async (res: Reservation, status: ReservationStatus) => {
    try {
      await api.updateReservationStatus(res.id, status);
      onNotify(`Reservation ${res.code} (${res.guestName}) marked ${status.replace('_', ' ')}.`, 'success');
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update reservation', 'error');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!timeSlot) {
      onNotify('Please select an available time slot.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const created = await api.createReservation({
        guestName: guestName.trim(),
        guestPhone: guestPhone.trim(),
        partySize,
        date: bookDate,
        timeSlot,
        zonePreference: zonePref,
        notes: notes.trim()
      });
      onNotify(
        `Confirmed ${created.code} for ${created.guestName} at Table ${created.tableNumber || 'TBD'}.`,
        'success'
      );
      setShowNewModal(false);
      setGuestName('');
      setGuestPhone('');
      setNotes('');
      onDateChange(bookDate);
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Booking failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guest, phone, or TF-code..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => onDateChange(e.target.value)}
              className="bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ReservationStatus)}
            className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
          >
            <option value="all">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="seated">Seated</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no_show">No Show</option>
          </select>
        </div>

        <button
          onClick={() => {
            setBookDate(selectedDate || getTodayDate());
            setShowNewModal(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          New Reservation
        </button>
      </div>

      {/* Reservations List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-10 text-center text-slate-400 text-sm">
          No reservations found for {selectedDate} matching your filters.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 flex flex-wrap items-center justify-between gap-3 hover:border-slate-700 transition"
            >
              <div className="flex items-start sm:items-center gap-3.5">
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-center min-w-[68px]">
                  <div className="text-sm font-bold text-amber-400">{r.timeSlot}</div>
                  <div className="text-[10px] text-slate-400 font-mono">{r.code}</div>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-white">{r.guestName}</span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-300 bg-slate-800 px-2 py-0.5 rounded-md">
                      <Users className="w-3 h-3 text-amber-400" />
                      {r.partySize}
                    </span>
                    {r.tableNumber && (
                      <span className="text-xs text-sky-300 bg-sky-500/10 border border-sky-500/20 px-2 py-0.5 rounded-md font-medium">
                        Table {r.tableNumber} ({r.tableZone})
                      </span>
                    )}
                    <span className={`text-[11px] px-2 py-0.5 rounded-full border font-medium capitalize ${STATUS_BADGE[r.status]}`}>
                      {r.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-3">
                    <span>{r.guestPhone}</span>
                    {r.notes && <span className="text-slate-300 italic">“{r.notes}”</span>}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-1.5">
                {r.status === 'confirmed' && (
                  <>
                    <button
                      onClick={() => handleStatusUpdate(r, 'seated')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-medium cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      Seat
                    </button>
                    <button
                      onClick={() => handleStatusUpdate(r, 'no_show')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
                    >
                      <UserX className="w-3.5 h-3.5" />
                      No-Show
                    </button>
                    <button
                      onClick={() => handleStatusUpdate(r, 'cancelled')}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                  </>
                )}

                {r.status === 'seated' && (
                  <button
                    onClick={() => handleStatusUpdate(r, 'completed')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 text-xs font-medium cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Complete & Bus
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Reservation Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-white">Create Host Reservation</h3>
              <button onClick={() => setShowNewModal(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Guest Name *</label>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Full name"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={bookDate}
                    onChange={(e) => setBookDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Party Size *</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={partySize}
                    onChange={(e) => setPartySize(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Zone</label>
                  <select
                    value={zonePref}
                    onChange={(e) => setZonePref(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="Any">Any Zone</option>
                    <option value="Main Dining">Main Dining</option>
                    <option value="Booth">Booth</option>
                    <option value="Patio">Patio</option>
                    <option value="Bar">Bar</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Select Available Time Slot {loadingSlots && <span className="text-amber-400">(checking...)</span>}
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {slots.map((s) => (
                    <button
                      type="button"
                      key={s.timeSlot}
                      disabled={!s.isAvailable}
                      onClick={() => setTimeSlot(s.timeSlot)}
                      className={`py-1.5 px-2 rounded-lg text-xs font-medium border transition ${
                        !s.isAvailable
                          ? 'bg-slate-950/40 border-slate-800/50 text-slate-600 line-through cursor-not-allowed'
                          : timeSlot === s.timeSlot
                            ? 'bg-amber-500 border-amber-400 text-slate-950 font-semibold cursor-pointer'
                            : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-amber-500/60 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-center gap-1">
                        <Clock className="w-3 h-3" />
                        {s.timeSlot}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Special Requests / Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Allergies, celebration, high chair..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !timeSlot}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Booking...' : 'Confirm & Assign Table'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
