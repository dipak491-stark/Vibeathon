export type TableZone = 'Main Dining' | 'Patio' | 'Booth' | 'Bar';
export type TableStatus = 'available' | 'reserved' | 'occupied' | 'cleaning';

export interface RestaurantTable {
  id: number;
  number: string;
  name: string;
  capacity: number;
  zone: TableZone;
  status: TableStatus;
  currentParty: string | null;
  seatedAt: string | null;
  updatedAt: string;
}

export type ReservationStatus = 'confirmed' | 'seated' | 'completed' | 'cancelled' | 'no_show';

export interface Reservation {
  id: number;
  code: string;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  partySize: number;
  date: string;
  timeSlot: string;
  durationMinutes: number;
  tableId: number | null;
  tableNumber?: string | null;
  tableZone?: string | null;
  zonePreference: string;
  status: ReservationStatus;
  notes: string;
  createdAt: string;
}

export type WaitlistStatus = 'waiting' | 'seated' | 'cancelled';

export interface WaitlistEntry {
  id: number;
  guestName: string;
  guestPhone: string;
  partySize: number;
  zonePreference: string;
  estimatedWaitMins: number;
  status: WaitlistStatus;
  notes: string;
  createdAt: string;
}
