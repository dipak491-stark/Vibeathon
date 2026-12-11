import type {
  Analytics,
  Reservation,
  ReservationStatus,
  RestaurantTable,
  TableStatus,
  TimeSlotAvailability,
  WaitlistEntry
} from './types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function getTodayDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const api = {
  getAnalytics: (date: string) => request<Analytics>(`/api/analytics?date=${encodeURIComponent(date)}`),

  getTables: () => request<RestaurantTable[]>('/api/tables'),
  createTable: (payload: { number: string; name: string; capacity: number; zone: string }) =>
    request<RestaurantTable>('/api/tables', { method: 'POST', body: JSON.stringify(payload) }),
  updateTableStatus: (id: number, status: TableStatus, currentParty?: string | null) =>
    request<RestaurantTable>(`/api/tables/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, currentParty })
    }),
  deleteTable: (id: number) => request<{ ok: boolean }>(`/api/tables/${id}`, { method: 'DELETE' }),

  getAvailability: (date: string, partySize: number, zone: string) =>
    request<{ date: string; partySize: number; zone: string; slots: TimeSlotAvailability[] }>(
      `/api/availability?date=${encodeURIComponent(date)}&partySize=${partySize}&zone=${encodeURIComponent(zone)}`
    ),

  getReservations: (params?: { date?: string; status?: string; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.date) qs.set('date', params.date);
    if (params?.status) qs.set('status', params.status);
    if (params?.q) qs.set('q', params.q);
    return request<Reservation[]>(`/api/reservations?${qs.toString()}`);
  },
  lookupReservation: (code: string) => request<Reservation>(`/api/reservations/lookup/${encodeURIComponent(code)}`),
  createReservation: (payload: {
    guestName: string;
    guestPhone: string;
    guestEmail?: string;
    partySize: number;
    date: string;
    timeSlot: string;
    zonePreference: string;
    tableId?: number;
    notes?: string;
  }) => request<Reservation>('/api/reservations', { method: 'POST', body: JSON.stringify(payload) }),
  updateReservationStatus: (id: number, status: ReservationStatus) =>
    request<Reservation>(`/api/reservations/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }),

  getWaitlist: () => request<WaitlistEntry[]>('/api/waitlist'),
  addToWaitlist: (payload: {
    guestName: string;
    guestPhone: string;
    partySize: number;
    zonePreference: string;
    estimatedWaitMins?: number;
    notes?: string;
  }) => request<WaitlistEntry>('/api/waitlist', { method: 'POST', body: JSON.stringify(payload) }),
  seatFromWaitlist: (id: number, tableId?: number) =>
    request<{ ok: boolean; seatedTable: RestaurantTable }>(`/api/waitlist/${id}/seat`, {
      method: 'POST',
      body: JSON.stringify({ tableId })
    }),
  cancelWaitlist: (id: number) => request<{ ok: boolean }>(`/api/waitlist/${id}/cancel`, { method: 'PATCH' }),

  resetDemo: () => request<{ ok: boolean; message: string }>('/api/demo/reset', { method: 'POST' })
};
