import React, { useState } from 'react';
import { Clock, Plus, UserCheck, Users, X } from 'lucide-react';
import type { WaitlistEntry } from '../types';
import { api } from '../api';

interface WaitlistPanelProps {
  waitlist: WaitlistEntry[];
  onRefresh: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const WaitlistPanel: React.FC<WaitlistPanelProps> = ({ waitlist, onRefresh, onNotify }) => {
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [partySize, setPartySize] = useState(2);
  const [zonePreference, setZonePreference] = useState('Any');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await api.addToWaitlist({
        guestName: guestName.trim(),
        guestPhone: guestPhone.trim(),
        partySize,
        zonePreference,
        notes: notes.trim()
      });
      onNotify(`${created.guestName} added to waitlist (~${created.estimatedWaitMins} min).`, 'success');
      setGuestName('');
      setGuestPhone('');
      setNotes('');
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to add to waitlist', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSeat = async (entry: WaitlistEntry) => {
    try {
      const res = await api.seatFromWaitlist(entry.id);
      onNotify(`${entry.guestName} seated at Table ${res.seatedTable.number}!`, 'success');
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'No suitable table available yet', 'error');
    }
  };

  const handleCancel = async (entry: WaitlistEntry) => {
    try {
      await api.cancelWaitlist(entry.id);
      onNotify(`${entry.guestName} removed from waitlist.`, 'success');
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to remove entry', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Add Walk-in Form */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 h-fit">
        <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
          <Plus className="w-4 h-4 text-amber-400" />
          Add Walk-in to Waitlist
        </h3>
        <form onSubmit={handleAdd} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Guest Name *</label>
            <input
              type="text"
              required
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="e.g. Meera Nair"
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
          <div className="grid grid-cols-2 gap-3">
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
              <label className="block text-xs font-medium text-slate-300 mb-1">Zone Pref</label>
              <select
                value={zonePreference}
                onChange={(e) => setZonePreference(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              >
                <option value="Any">Any</option>
                <option value="Main Dining">Main Dining</option>
                <option value="Booth">Booth</option>
                <option value="Patio">Patio</option>
                <option value="Bar">Bar</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional preference"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Adding...' : 'Add to Queue'}
          </button>
        </form>
      </div>

      {/* Active Queue */}
      <div className="lg:col-span-2 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            Active Waitlist Queue ({waitlist.length})
          </h3>
        </div>

        {waitlist.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-10 text-center text-slate-400 text-sm">
            No parties currently waiting. Walk-ins can be seated immediately or added here.
          </div>
        ) : (
          waitlist.map((entry, idx) => (
            <div
              key={entry.id}
              className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold text-sm flex items-center justify-center">
                  #{idx + 1}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-white">{entry.guestName}</span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-200 bg-slate-800 px-2 py-0.5 rounded-md">
                      <Users className="w-3 h-3 text-amber-400" />
                      {entry.partySize}
                    </span>
                    <span className="text-xs text-slate-400 bg-slate-950 border border-slate-800 px-2 py-0.5 rounded-md">
                      {entry.zonePreference}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-3">
                    <span>{entry.guestPhone}</span>
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Clock className="w-3 h-3" /> ~{entry.estimatedWaitMins} min wait
                    </span>
                    {entry.notes && <span className="italic text-slate-300">“{entry.notes}”</span>}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleSeat(entry)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-medium cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  Seat Best Table
                </button>
                <button
                  onClick={() => handleCancel(entry)}
                  title="Remove from waitlist"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
