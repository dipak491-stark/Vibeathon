import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Plus,
  Sparkles,
  Trash2,
  Users,
  Utensils,
  X
} from 'lucide-react';
import type { RestaurantTable, TableStatus, TableZone } from '../types';
import { api } from '../api';

interface FloorPlanProps {
  tables: RestaurantTable[];
  onRefresh: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const ZONES: ('All' | TableZone)[] = ['All', 'Main Dining', 'Booth', 'Patio', 'Bar'];

const STATUS_META: Record<
  TableStatus,
  { label: string; badge: string; cardBorder: string; dot: string }
> = {
  available: {
    label: 'Available',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    cardBorder: 'border-emerald-500/30 hover:border-emerald-400/60 bg-slate-900/80',
    dot: 'bg-emerald-400'
  },
  reserved: {
    label: 'Reserved',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    cardBorder: 'border-amber-500/35 hover:border-amber-400/60 bg-slate-900/80',
    dot: 'bg-amber-400'
  },
  occupied: {
    label: 'Occupied',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    cardBorder: 'border-rose-500/35 hover:border-rose-400/60 bg-slate-900/80',
    dot: 'bg-rose-400'
  },
  cleaning: {
    label: 'Cleaning',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    cardBorder: 'border-sky-500/35 hover:border-sky-400/60 bg-slate-900/80',
    dot: 'bg-sky-400'
  }
};

export const FloorPlan: React.FC<FloorPlanProps> = ({ tables, onRefresh, onNotify }) => {
  const [selectedZone, setSelectedZone] = useState<'All' | TableZone>('All');
  const [selectedStatus, setSelectedStatus] = useState<'All' | TableStatus>('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [walkInTable, setWalkInTable] = useState<RestaurantTable | null>(null);
  const [walkInName, setWalkInName] = useState('');
  const [walkInSize, setWalkInSize] = useState(2);

  // Add table form
  const [newNumber, setNewNumber] = useState('');
  const [newName, setNewName] = useState('');
  const [newCapacity, setNewCapacity] = useState(4);
  const [newZone, setNewZone] = useState<TableZone>('Main Dining');
  const [submitting, setSubmitting] = useState(false);

  const filtered = tables.filter((t) => {
    if (selectedZone !== 'All' && t.zone !== selectedZone) return false;
    if (selectedStatus !== 'All' && t.status !== selectedStatus) return false;
    return true;
  });

  const handleStatusChange = async (table: RestaurantTable, status: TableStatus, party?: string | null) => {
    try {
      await api.updateTableStatus(table.id, status, party);
      onNotify(`Table ${table.number} marked as ${status}.`, 'success');
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update table', 'error');
    }
  };

  const handleSeatWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkInTable) return;
    const label = walkInName.trim() ? `${walkInName.trim()} (${walkInSize})` : `Walk-in (${walkInSize})`;
    await handleStatusChange(walkInTable, 'occupied', label);
    setWalkInTable(null);
    setWalkInName('');
  };

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.createTable({
        number: newNumber.trim(),
        name: newName.trim(),
        capacity: newCapacity,
        zone: newZone
      });
      onNotify(`Table ${newNumber.trim().toUpperCase()} added to ${newZone}.`, 'success');
      setShowAddModal(false);
      setNewNumber('');
      setNewName('');
      setNewCapacity(4);
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to add table', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTable = async (table: RestaurantTable) => {
    if (table.status === 'occupied') {
      onNotify('Cannot delete an occupied table. Free it first.', 'error');
      return;
    }
    try {
      await api.deleteTable(table.id);
      onNotify(`Table ${table.number} removed.`, 'success');
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to remove table', 'error');
    }
  };

  return (
    <div className="space-y-4">
      {/* Controls bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {ZONES.map((zone) => (
            <button
              key={zone}
              onClick={() => setSelectedZone(zone)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                selectedZone === zone
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700'
              }`}
            >
              {zone}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as 'All' | TableStatus)}
            className="bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-amber-500"
          >
            <option value="All">All Statuses</option>
            <option value="available">Available</option>
            <option value="reserved">Reserved</option>
            <option value="occupied">Occupied</option>
            <option value="cleaning">Cleaning</option>
          </select>

          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium border border-slate-700 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-amber-400" />
            Add Table
          </button>
        </div>
      </div>

      {/* Table Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-10 text-center text-slate-400 text-sm">
          No tables match the selected zone or status filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filtered.map((table) => {
            const meta = STATUS_META[table.status];
            return (
              <div
                key={table.id}
                className={`rounded-xl border p-4 transition flex flex-col justify-between gap-3 ${meta.cardBorder}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-white tracking-tight">{table.number}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-medium">
                          {table.zone}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{table.name}</p>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${meta.badge}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Users className="w-3.5 h-3.5" />
                      Seats {table.capacity}
                    </span>
                    {table.status !== 'occupied' && (
                      <button
                        onClick={() => handleDeleteTable(table)}
                        title="Remove table"
                        className="text-slate-600 hover:text-rose-400 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {table.currentParty && (
                    <div className="mt-2.5 px-2.5 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800/80 text-xs text-slate-200 flex items-center gap-1.5">
                      <Utensils className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="truncate">{table.currentParty}</span>
                    </div>
                  )}
                </div>

                {/* Quick Actions */}
                <div className="pt-2 border-t border-slate-800/70 flex flex-wrap gap-1.5">
                  {table.status === 'available' && (
                    <button
                      onClick={() => {
                        setWalkInTable(table);
                        setWalkInSize(Math.min(2, table.capacity));
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-medium border border-emerald-500/30 transition cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" />
                      Seat Walk-in
                    </button>
                  )}

                  {table.status === 'reserved' && (
                    <>
                      <button
                        onClick={() => handleStatusChange(table, 'occupied')}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-xs font-medium border border-amber-500/30 transition cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Seat Party
                      </button>
                      <button
                        onClick={() => handleStatusChange(table, 'available', null)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition cursor-pointer"
                      >
                        Release
                      </button>
                    </>
                  )}

                  {table.status === 'occupied' && (
                    <>
                      <button
                        onClick={() => handleStatusChange(table, 'cleaning', null)}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 text-xs font-medium border border-sky-500/30 transition cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Bus / Clean
                      </button>
                      <button
                        onClick={() => handleStatusChange(table, 'available', null)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition cursor-pointer"
                      >
                        Free
                      </button>
                    </>
                  )}

                  {table.status === 'cleaning' && (
                    <button
                      onClick={() => handleStatusChange(table, 'available', null)}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-medium border border-emerald-500/30 transition cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Mark Ready
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Seat Walk-in Modal */}
      {walkInTable && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-white">
                Seat Walk-in at {walkInTable.number}
              </h3>
              <button onClick={() => setWalkInTable(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSeatWalkIn} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Guest Name (optional)</label>
                <input
                  type="text"
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  placeholder="e.g. Walk-in Guest"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Party Size (max {walkInTable.capacity})
                </label>
                <input
                  type="number"
                  min={1}
                  max={walkInTable.capacity}
                  value={walkInSize}
                  onChange={(e) => setWalkInSize(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWalkInTable(null)}
                  className="px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                >
                  Confirm Seating
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Table Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-white">Add New Table</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateTable} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Table Number *</label>
                  <input
                    type="text"
                    required
                    value={newNumber}
                    onChange={(e) => setNewNumber(e.target.value)}
                    placeholder="e.g. T6"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Capacity *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={20}
                    value={newCapacity}
                    onChange={(e) => setNewCapacity(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Table Label *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Corner Four-Top"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Zone *</label>
                <select
                  value={newZone}
                  onChange={(e) => setNewZone(e.target.value as TableZone)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="Main Dining">Main Dining</option>
                  <option value="Booth">Booth</option>
                  <option value="Patio">Patio</option>
                  <option value="Bar">Bar</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Adding...' : 'Create Table'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
