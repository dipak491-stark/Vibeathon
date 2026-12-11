import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  Sparkles,
  Users,
  XCircle
} from 'lucide-react';
import type { Reservation, TimeSlotAvailability } from '../types';
import { api, getTodayDate } from '../api';

interface GuestPortalProps {
  onBooked: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const GuestPortal: React.FC<GuestPortalProps> = ({ onBooked, onNotify }) => {
  const [date, setDate] = useState(getTodayDate());
  const [partySize, setPartySize] = useState(2);
  const [zone, setZone] = useState('Any');
  const [slots, setSlots] = useState<TimeSlotAvailability[]>([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Reservation | null>(null);

  // Lookup
  const [lookupCode, setLookupCode] = useState('');
  const [lookupResult, setLookupResult] = useState<Reservation | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    api
      .getAvailability(date, partySize, zone)
      .then((res) => {
        if (!active) return;
        setSlots(res.slots);
        if (!res.slots.find((s) => s.timeSlot === selectedSlot && s.isAvailable)) {
          const first = res.slots.find((s) => s.isAvailable);
          setSelectedSlot(first ? first.timeSlot : '');
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [date, partySize, zone]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) {
      onNotify('Please pick an available time slot.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const created = await api.createReservation({
        guestName: guestName.trim(),
        guestPhone: guestPhone.trim(),
        guestEmail: guestEmail.trim(),
        partySize,
        date,
        timeSlot: selectedSlot,
        zonePreference: zone,
        notes: notes.trim()
      });
      setConfirmedBooking(created);
      onNotify(`Reservation ${created.code} confirmed!`, 'success');
      onBooked();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not complete reservation', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupCode.trim()) return;
    setLookupLoading(true);
    try {
      const found = await api.lookupReservation(lookupCode.trim());
      setLookupResult(found);
    } catch (err) {
      setLookupResult(null);
      onNotify(err instanceof Error ? err.message : 'Reservation not found', 'error');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleCancelLookup = async () => {
    if (!lookupResult) return;
    try {
      const updated = await api.updateReservationStatus(lookupResult.id, 'cancelled');
      setLookupResult(updated);
      onNotify(`Reservation ${updated.code} cancelled.`, 'success');
      onBooked();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to cancel reservation', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Main Booking Card */}
      <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/85 p-6 shadow-xl">
        {confirmedBooking ? (
          <div className="text-center py-6 space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold">
                Table Reserved
              </p>
              <h2 className="text-2xl font-bold text-white mt-1">
                See you soon, {confirmedBooking.guestName}!
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Save your booking code to manage or check in at the host stand.
              </p>
            </div>

            <div className="max-w-md mx-auto rounded-xl bg-slate-950 border border-slate-800 p-4 text-left space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Booking Code</span>
                <span className="font-mono font-bold text-amber-400">{confirmedBooking.code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Date & Time</span>
                <span className="text-white font-medium">
                  {confirmedBooking.date} at {confirmedBooking.timeSlot}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Party Size</span>
                <span className="text-white font-medium">{confirmedBooking.partySize} Guests</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Assigned Table</span>
                <span className="text-sky-300 font-medium">
                  Table {confirmedBooking.tableNumber} ({confirmedBooking.tableZone})
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                setConfirmedBooking(null);
                setGuestName('');
                setGuestPhone('');
                setGuestEmail('');
                setNotes('');
              }}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Book Another Table
            </button>
          </div>
        ) : (
          <form onSubmit={handleBook} className="space-y-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5" />
                Instant Confirmation
              </span>
              <h2 className="text-xl font-bold text-white mt-2">Reserve Your Table</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Real-time availability with automatic best-fit table matching.
              </p>
            </div>

            {/* Step 1: Party, Date, Zone */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  <Calendar className="w-3.5 h-3.5 inline mr-1 text-amber-400" />
                  Date
                </label>
                <input
                  type="date"
                  required
                  min={getTodayDate()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  <Users className="w-3.5 h-3.5 inline mr-1 text-amber-400" />
                  Party Size
                </label>
                <select
                  value={partySize}
                  onChange={(e) => setPartySize(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Guest' : 'Guests'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  <MapPin className="w-3.5 h-3.5 inline mr-1 text-amber-400" />
                  Seating Area
                </label>
                <select
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="Any">Best Available (Any)</option>
                  <option value="Main Dining">Main Dining</option>
                  <option value="Booth">Booth</option>
                  <option value="Patio">Patio</option>
                  <option value="Bar">Bar</option>
                </select>
              </div>
            </div>

            {/* Step 2: Time Slots */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                <Clock className="w-3.5 h-3.5 inline mr-1 text-amber-400" />
                Available Time Slots {loadingSlots && <span className="text-amber-400">(updating...)</span>}
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {slots.map((slot) => (
                  <button
                    type="button"
                    key={slot.timeSlot}
                    disabled={!slot.isAvailable}
                    onClick={() => setSelectedSlot(slot.timeSlot)}
                    className={`py-2 px-2.5 rounded-xl border text-center transition ${
                      !slot.isAvailable
                        ? 'bg-slate-950/40 border-slate-800/50 text-slate-600 cursor-not-allowed'
                        : selectedSlot === slot.timeSlot
                          ? 'bg-amber-500 border-amber-400 text-slate-950 font-semibold shadow-md cursor-pointer'
                          : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-amber-500/60 cursor-pointer'
                    }`}
                  >
                    <div className="text-xs font-semibold">{slot.timeSlot}</div>
                    <div
                      className={`text-[10px] ${
                        !slot.isAvailable
                          ? 'text-slate-600'
                          : selectedSlot === slot.timeSlot
                            ? 'text-slate-900'
                            : 'text-emerald-400'
                      }`}
                    >
                      {slot.isAvailable ? `${slot.availableCount} left` : 'Full'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 3: Guest Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Your name"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="For SMS updates"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Email (optional)</label>
                <input
                  type="email"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Special Requests</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Birthday, allergy, high chair..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !selectedSlot}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold transition disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Confirming Reservation...' : `Confirm Reservation for ${selectedSlot || '...'}`}
            </button>
          </form>
        )}
      </div>

      {/* Lookup / Manage Existing Booking */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5 h-fit space-y-4">
        <div>
          <h3 className="text-base font-semibold text-white">Manage Booking</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Enter your confirmation code (e.g. <span className="font-mono text-amber-400">TF-1042</span>) to check status or cancel.
          </p>
        </div>

        <form onSubmit={handleLookup} className="flex gap-2">
          <input
            type="text"
            value={lookupCode}
            onChange={(e) => setLookupCode(e.target.value)}
            placeholder="TF-1042"
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white font-mono uppercase focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={lookupLoading}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            Find
          </button>
        </form>

        {lookupResult && (
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-amber-400 text-sm">{lookupResult.code}</span>
              <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-200 capitalize font-medium">
                {lookupResult.status.replace('_', ' ')}
              </span>
            </div>
            <div className="text-slate-300 space-y-1">
              <div>
                <span className="text-slate-500">Guest:</span> {lookupResult.guestName} ({lookupResult.partySize} guests)
              </div>
              <div>
                <span className="text-slate-500">When:</span> {lookupResult.date} at {lookupResult.timeSlot}
              </div>
              <div>
                <span className="text-slate-500">Table:</span>{' '}
                {lookupResult.tableNumber ? `${lookupResult.tableNumber} (${lookupResult.tableZone})` : 'Auto-assigned'}
              </div>
            </div>

            {lookupResult.status === 'confirmed' && (
              <button
                onClick={handleCancelLookup}
                className="w-full mt-2 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                Cancel Reservation
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
