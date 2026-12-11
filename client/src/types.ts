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
  tableNumber: string | null;
  tableZone: string | null;
  zonePreference: string;
  status: ReservationStatus;
  notes: string;
  createdAt: string;
}

export interface WaitlistEntry {
  id: number;
  guestName: string;
  guestPhone: string;
  partySize: number;
  zonePreference: string;
  estimatedWaitMins: number;
  status: 'waiting' | 'seated' | 'cancelled';
  notes: string;
  createdAt: string;
}

export interface TimeSlotAvailability {
  timeSlot: string;
  isAvailable: boolean;
  availableCount: number;
  bestTable: RestaurantTable | null;
}

export interface ZoneBreakdown {
  zone: string;
  total: number;
  occupied: number;
  available: number;
  occupancyPct: number;
}

export interface Analytics {
  date: string;
  totalTables: number;
  availableTables: number;
  occupiedTables: number;
  reservedTables: number;
  cleaningTables: number;
  totalCapacity: number;
  occupiedCapacity: number;
  occupancyRate: number;
  upcomingReservations: number;
  seatedReservations: number;
  completedReservations: number;
  totalCoversBooked: number;
  activeWaitlist: number;
  avgWaitMins: number;
  zoneBreakdown: ZoneBreakdown[];
}
