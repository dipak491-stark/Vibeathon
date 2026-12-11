import { Router, Request, Response } from 'express';
import { db } from './db.js';
import { getTodayDate, seedIfEmpty } from './seed.js';

export const router = Router();

const TIME_SLOTS = [
  '11:30', '12:00', '12:30', '13:00', '13:30', '14:00',
  '17:30', '18:00', '18:30', '19:00', '19:30', '20:00',
  '20:30', '21:00', '21:30', '22:00'
];

const VALID_ZONES = ['Main Dining', 'Patio', 'Booth', 'Bar'];
const VALID_TABLE_STATUSES = ['available', 'reserved', 'occupied', 'cleaning'];
const VALID_RES_STATUSES = ['confirmed', 'seated', 'completed', 'cancelled', 'no_show'];

function toMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

function intervalsOverlap(startA: number, durA: number, startB: number, durB: number): boolean {
  return startA < startB + durB && startB < startA + durA;
}

function mapTable(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    number: String(row.number),
    name: String(row.name),
    capacity: Number(row.capacity),
    zone: String(row.zone),
    status: String(row.status),
    currentParty: row.current_party ? String(row.current_party) : null,
    seatedAt: row.seated_at ? String(row.seated_at) : null,
    updatedAt: String(row.updated_at)
  };
}

function mapReservation(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    code: String(row.code),
    guestName: String(row.guest_name),
    guestPhone: String(row.guest_phone),
    guestEmail: String(row.guest_email || ''),
    partySize: Number(row.party_size),
    date: String(row.date),
    timeSlot: String(row.time_slot),
    durationMinutes: Number(row.duration_minutes),
    tableId: row.table_id != null ? Number(row.table_id) : null,
    tableNumber: row.table_number ? String(row.table_number) : null,
    tableZone: row.table_zone ? String(row.table_zone) : null,
    zonePreference: String(row.zone_preference),
    status: String(row.status),
    notes: String(row.notes || ''),
    createdAt: String(row.created_at)
  };
}

function mapWaitlist(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    guestName: String(row.guest_name),
    guestPhone: String(row.guest_phone),
    partySize: Number(row.party_size),
    zonePreference: String(row.zone_preference),
    estimatedWaitMins: Number(row.estimated_wait_mins),
    status: String(row.status),
    notes: String(row.notes || ''),
    createdAt: String(row.created_at)
  };
}

function findAvailableTablesForSlot(
  date: string,
  timeSlot: string,
  partySize: number,
  zonePreference: string,
  durationMinutes = 90,
  excludeReservationId?: number
) {
  const allTables = db
    .prepare('SELECT * FROM restaurant_tables WHERE capacity >= ? ORDER BY capacity ASC, id ASC')
    .all(partySize) as Record<string, unknown>[];

  const zoneFiltered =
    zonePreference && zonePreference !== 'Any'
      ? allTables.filter((t) => t.zone === zonePreference)
      : allTables;

  const activeReservations = db
    .prepare(
      `SELECT id, table_id, time_slot, duration_minutes
       FROM reservations
       WHERE date = ? AND status IN ('confirmed', 'seated') AND table_id IS NOT NULL`
    )
    .all(date) as Array<{ id: number; table_id: number; time_slot: string; duration_minutes: number }>;

  const targetStart = toMinutes(timeSlot);

  return zoneFiltered.filter((table) => {
    const tableId = Number(table.id);
    const hasConflict = activeReservations.some((res) => {
      if (excludeReservationId && res.id === excludeReservationId) return false;
      if (res.table_id !== tableId) return false;
      return intervalsOverlap(targetStart, durationMinutes, toMinutes(res.time_slot), res.duration_minutes);
    });
    return !hasConflict;
  });
}

function generateBookingCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `TF-${num}`;
}

// Health check
router.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Demo reset
router.post('/demo/reset', (_req: Request, res: Response) => {
  seedIfEmpty(true);
  res.json({ ok: true, message: 'Demo data reset to fresh state.' });
});

// ==================== TABLES ====================
router.get('/tables', (_req: Request, res: Response) => {
  const rows = db.prepare('SELECT * FROM restaurant_tables ORDER BY zone ASC, number ASC').all() as Record<string, unknown>[];
  res.json(rows.map(mapTable));
});

router.post('/tables', (req: Request, res: Response) => {
  const { number, name, capacity, zone } = req.body;
  if (!number || typeof number !== 'string' || !number.trim()) {
    return res.status(400).json({ error: 'Table number is required.' });
  }
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Table name is required.' });
  }
  const cap = Number(capacity);
  if (!Number.isInteger(cap) || cap < 1 || cap > 20) {
    return res.status(400).json({ error: 'Capacity must be an integer between 1 and 20.' });
  }
  if (!VALID_ZONES.includes(zone)) {
    return res.status(400).json({ error: `Zone must be one of: ${VALID_ZONES.join(', ')}` });
  }

  try {
    const now = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO restaurant_tables (number, name, capacity, zone, status, current_party, seated_at, updated_at)
         VALUES (?, ?, ?, ?, 'available', NULL, NULL, ?)`
      )
      .run(number.trim().toUpperCase(), name.trim(), cap, zone, now);
    const created = db.prepare('SELECT * FROM restaurant_tables WHERE id = ?').get(result.lastInsertRowid) as Record<string, unknown>;
    return res.status(201).json(mapTable(created));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create table';
    if (message.includes('UNIQUE')) {
      return res.status(409).json({ error: `Table ${number.trim().toUpperCase()} already exists.` });
    }
    return res.status(500).json({ error: message });
  }
});

router.patch('/tables/:id/status', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { status, currentParty } = req.body;

  if (!VALID_TABLE_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Invalid table status. Must be one of: ${VALID_TABLE_STATUSES.join(', ')}` });
  }

  const existing = db.prepare('SELECT * FROM restaurant_tables WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    return res.status(404).json({ error: 'Table not found.' });
  }

  const now = new Date().toISOString();
  const nextParty: string | null =
    status === 'available' || status === 'cleaning'
      ? null
      : currentParty !== undefined
        ? (currentParty ? String(currentParty) : null)
        : (existing.current_party ? String(existing.current_party) : null);
  const seatedAt: string | null =
    status === 'occupied'
      ? now
      : status === 'available'
        ? null
        : (existing.seated_at ? String(existing.seated_at) : null);

  db.prepare(
    `UPDATE restaurant_tables SET status = ?, current_party = ?, seated_at = ?, updated_at = ? WHERE id = ?`
  ).run(status, nextParty, seatedAt, now, id);

  const updated = db.prepare('SELECT * FROM restaurant_tables WHERE id = ?').get(id) as Record<string, unknown>;
  res.json(mapTable(updated));
});

router.delete('/tables/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM restaurant_tables WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Table not found.' });
  }
  db.prepare('DELETE FROM restaurant_tables WHERE id = ?').run(id);
  res.json({ ok: true });
});

// ==================== AVAILABILITY ====================
router.get('/availability', (req: Request, res: Response) => {
  const date = String(req.query.date || getTodayDate());
  const partySize = Math.max(1, Math.min(20, Number(req.query.partySize || 2)));
  const zone = String(req.query.zone || 'Any');

  const slots = TIME_SLOTS.map((slot) => {
    const availableTables = findAvailableTablesForSlot(date, slot, partySize, zone);
    return {
      timeSlot: slot,
      isAvailable: availableTables.length > 0,
      availableCount: availableTables.length,
      bestTable: availableTables.length > 0 ? mapTable(availableTables[0]) : null
    };
  });

  res.json({ date, partySize, zone, slots });
});

// ==================== RESERVATIONS ====================
router.get('/reservations', (req: Request, res: Response) => {
  const date = req.query.date ? String(req.query.date) : null;
  const status = req.query.status ? String(req.query.status) : null;
  const q = req.query.q ? String(req.query.q).trim().toLowerCase() : '';

  let sql = `
    SELECT r.*, t.number AS table_number, t.zone AS table_zone
    FROM reservations r
    LEFT JOIN restaurant_tables t ON r.table_id = t.id
    WHERE 1=1
  `;
  const params: (string | number)[] = [];

  if (date && date !== 'all') {
    sql += ' AND r.date = ?';
    params.push(date);
  }
  if (status && status !== 'all') {
    sql += ' AND r.status = ?';
    params.push(status);
  }
  if (q) {
    sql += ' AND (LOWER(r.guest_name) LIKE ? OR LOWER(r.code) LIKE ? OR r.guest_phone LIKE ?)';
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  sql += ' ORDER BY r.date ASC, r.time_slot ASC, r.id DESC';
  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  res.json(rows.map(mapReservation));
});

router.get('/reservations/lookup/:code', (req: Request, res: Response) => {
  const code = String(req.params.code).trim().toUpperCase();
  const row = db
    .prepare(
      `SELECT r.*, t.number AS table_number, t.zone AS table_zone
       FROM reservations r
       LEFT JOIN restaurant_tables t ON r.table_id = t.id
       WHERE UPPER(r.code) = ?`
    )
    .get(code) as Record<string, unknown> | undefined;

  if (!row) {
    return res.status(404).json({ error: `No reservation found with code ${code}.` });
  }
  res.json(mapReservation(row));
});

router.post('/reservations', (req: Request, res: Response) => {
  const {
    guestName,
    guestPhone,
    guestEmail = '',
    partySize,
    date,
    timeSlot,
    durationMinutes = 90,
    zonePreference = 'Any',
    tableId,
    notes = ''
  } = req.body;

  if (!guestName || typeof guestName !== 'string' || guestName.trim().length < 2) {
    return res.status(400).json({ error: 'Guest name (at least 2 characters) is required.' });
  }
  if (!guestPhone || typeof guestPhone !== 'string' || guestPhone.trim().length < 6) {
    return res.status(400).json({ error: 'Valid guest phone number is required.' });
  }
  const size = Number(partySize);
  if (!Number.isInteger(size) || size < 1 || size > 20) {
    return res.status(400).json({ error: 'Party size must be between 1 and 20.' });
  }
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'Valid date (YYYY-MM-DD) is required.' });
  }
  if (!timeSlot || !/^\d{2}:\d{2}$/.test(timeSlot)) {
    return res.status(400).json({ error: 'Valid time slot (HH:MM) is required.' });
  }

  let assignedTableId: number | null = null;
  const availableTables = findAvailableTablesForSlot(date, timeSlot, size, zonePreference, Number(durationMinutes));

  if (tableId) {
    const requested = availableTables.find((t) => Number(t.id) === Number(tableId));
    if (!requested) {
      return res.status(409).json({
        error: 'The selected table is either too small or already booked during this time window.'
      });
    }
    assignedTableId = Number(requested.id);
  } else {
    if (availableTables.length === 0) {
      // Check if another zone has availability to give a helpful message
      const anyZoneTables =
        zonePreference !== 'Any' ? findAvailableTablesForSlot(date, timeSlot, size, 'Any', Number(durationMinutes)) : [];
      if (anyZoneTables.length > 0) {
        return res.status(409).json({
          error: `No tables available in ${zonePreference} for ${size} guests at ${timeSlot}. Try selecting "Any" zone (${anyZoneTables.length} option(s) available).`
        });
      }
      return res.status(409).json({
        error: `No tables available for ${size} guests at ${timeSlot} on ${date}. Please choose another time slot.`
      });
    }
    assignedTableId = Number(availableTables[0].id);
  }

  let code = generateBookingCode();
  while (db.prepare('SELECT 1 FROM reservations WHERE code = ?').get(code)) {
    code = generateBookingCode();
  }

  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO reservations (
        code, guest_name, guest_phone, guest_email, party_size, date, time_slot,
        duration_minutes, table_id, zone_preference, status, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?)`
    )
    .run(
      code,
      guestName.trim(),
      guestPhone.trim(),
      String(guestEmail).trim(),
      size,
      date,
      timeSlot,
      Number(durationMinutes),
      assignedTableId,
      zonePreference || 'Any',
      String(notes).trim(),
      now
    );

  // If reservation is for today and assigned table is currently available, mark it reserved for visibility
  if (date === getTodayDate() && assignedTableId) {
    const tbl = db.prepare('SELECT status FROM restaurant_tables WHERE id = ?').get(assignedTableId) as { status: string } | undefined;
    if (tbl && tbl.status === 'available') {
      db.prepare('UPDATE restaurant_tables SET status = ?, current_party = ?, updated_at = ? WHERE id = ?').run(
        'reserved',
        `${guestName.trim()} (${size}) · ${timeSlot}`,
        now,
        assignedTableId
      );
    }
  }

  const created = db
    .prepare(
      `SELECT r.*, t.number AS table_number, t.zone AS table_zone
       FROM reservations r
       LEFT JOIN restaurant_tables t ON r.table_id = t.id
       WHERE r.id = ?`
    )
    .get(result.lastInsertRowid) as Record<string, unknown>;

  res.status(201).json(mapReservation(created));
});

router.patch('/reservations/:id/status', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { status } = req.body;

  if (!VALID_RES_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_RES_STATUSES.join(', ')}` });
  }

  const existing = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    return res.status(404).json({ error: 'Reservation not found.' });
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE reservations SET status = ? WHERE id = ?').run(status, id);

  const tableId = existing.table_id ? Number(existing.table_id) : null;
  if (tableId) {
    if (status === 'seated') {
      db.prepare(
        `UPDATE restaurant_tables SET status = 'occupied', current_party = ?, seated_at = ?, updated_at = ? WHERE id = ?`
      ).run(`${existing.guest_name} (${existing.party_size})`, now, now, tableId);
    } else if (status === 'completed') {
      db.prepare(
        `UPDATE restaurant_tables SET status = 'cleaning', current_party = NULL, seated_at = NULL, updated_at = ? WHERE id = ?`
      ).run(now, tableId);
    } else if (status === 'cancelled' || status === 'no_show') {
      const tbl = db.prepare('SELECT status, current_party FROM restaurant_tables WHERE id = ?').get(tableId) as
        | { status: string; current_party: string | null }
        | undefined;
      if (tbl && tbl.status === 'reserved' && tbl.current_party?.includes(String(existing.guest_name))) {
        db.prepare(
          `UPDATE restaurant_tables SET status = 'available', current_party = NULL, updated_at = ? WHERE id = ?`
        ).run(now, tableId);
      }
    }
  }

  const updated = db
    .prepare(
      `SELECT r.*, t.number AS table_number, t.zone AS table_zone
       FROM reservations r
       LEFT JOIN restaurant_tables t ON r.table_id = t.id
       WHERE r.id = ?`
    )
    .get(id) as Record<string, unknown>;

  res.json(mapReservation(updated));
});

// ==================== WAITLIST ====================
router.get('/waitlist', (_req: Request, res: Response) => {
  const rows = db
    .prepare(`SELECT * FROM waitlist WHERE status = 'waiting' ORDER BY id ASC`)
    .all() as Record<string, unknown>[];
  res.json(rows.map(mapWaitlist));
});

router.post('/waitlist', (req: Request, res: Response) => {
  const { guestName, guestPhone, partySize, zonePreference = 'Any', estimatedWaitMins, notes = '' } = req.body;
  if (!guestName || typeof guestName !== 'string' || guestName.trim().length < 2) {
    return res.status(400).json({ error: 'Guest name is required.' });
  }
  if (!guestPhone || typeof guestPhone !== 'string' || guestPhone.trim().length < 6) {
    return res.status(400).json({ error: 'Valid phone number is required.' });
  }
  const size = Number(partySize);
  if (!Number.isInteger(size) || size < 1 || size > 20) {
    return res.status(400).json({ error: 'Party size must be between 1 and 20.' });
  }

  const queueCount = (db.prepare(`SELECT COUNT(*) as cnt FROM waitlist WHERE status = 'waiting'`).get() as { cnt: number }).cnt;
  const estWait = estimatedWaitMins !== undefined ? Math.max(5, Number(estimatedWaitMins)) : (queueCount + 1) * 10;

  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO waitlist (guest_name, guest_phone, party_size, zone_preference, estimated_wait_mins, status, notes, created_at)
       VALUES (?, ?, ?, ?, ?, 'waiting', ?, ?)`
    )
    .run(guestName.trim(), guestPhone.trim(), size, zonePreference || 'Any', estWait, String(notes).trim(), now);

  const created = db.prepare('SELECT * FROM waitlist WHERE id = ?').get(result.lastInsertRowid) as Record<string, unknown>;
  res.status(201).json(mapWaitlist(created));
});

router.post('/waitlist/:id/seat', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { tableId } = req.body || {};

  const entry = db.prepare(`SELECT * FROM waitlist WHERE id = ? AND status = 'waiting'`).get(id) as
    | Record<string, unknown>
    | undefined;
  if (!entry) {
    return res.status(404).json({ error: 'Waiting party not found.' });
  }

  const partySize = Number(entry.party_size);
  const zonePref = String(entry.zone_preference);

  let targetTable: Record<string, unknown> | undefined;
  if (tableId) {
    targetTable = db
      .prepare(`SELECT * FROM restaurant_tables WHERE id = ? AND status = 'available' AND capacity >= ?`)
      .get(Number(tableId), partySize) as Record<string, unknown> | undefined;
  } else {
    const candidates = db
      .prepare(`SELECT * FROM restaurant_tables WHERE status = 'available' AND capacity >= ? ORDER BY capacity ASC, id ASC`)
      .all(partySize) as Record<string, unknown>[];
    targetTable =
      zonePref !== 'Any'
        ? candidates.find((t) => t.zone === zonePref) || candidates[0]
        : candidates[0];
  }

  if (!targetTable) {
    return res.status(409).json({
      error: `No available table can currently accommodate ${partySize} guests. Free up or clean a table first.`
    });
  }

  const now = new Date().toISOString();
  db.prepare(`UPDATE waitlist SET status = 'seated' WHERE id = ?`).run(id);
  db.prepare(
    `UPDATE restaurant_tables SET status = 'occupied', current_party = ?, seated_at = ?, updated_at = ? WHERE id = ?`
  ).run(`${entry.guest_name} (${partySize})`, now, now, Number(targetTable.id));

  res.json({
    ok: true,
    seatedTable: mapTable(
      db.prepare('SELECT * FROM restaurant_tables WHERE id = ?').get(Number(targetTable.id)) as Record<string, unknown>
    )
  });
});

router.patch('/waitlist/:id/cancel', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const entry = db.prepare('SELECT * FROM waitlist WHERE id = ?').get(id);
  if (!entry) {
    return res.status(404).json({ error: 'Waitlist entry not found.' });
  }
  db.prepare(`UPDATE waitlist SET status = 'cancelled' WHERE id = ?`).run(id);
  res.json({ ok: true });
});

// ==================== ANALYTICS ====================
router.get('/analytics', (req: Request, res: Response) => {
  const date = String(req.query.date || getTodayDate());
  const tables = db.prepare('SELECT * FROM restaurant_tables').all() as Record<string, unknown>[];
  const reservations = db.prepare('SELECT * FROM reservations WHERE date = ?').all(date) as Record<string, unknown>[];
  const waiting = db.prepare(`SELECT * FROM waitlist WHERE status = 'waiting'`).all() as Record<string, unknown>[];

  const totalTables = tables.length;
  const availableTables = tables.filter((t) => t.status === 'available').length;
  const occupiedTables = tables.filter((t) => t.status === 'occupied').length;
  const reservedTables = tables.filter((t) => t.status === 'reserved').length;
  const cleaningTables = tables.filter((t) => t.status === 'cleaning').length;
  const totalCapacity = tables.reduce((acc, t) => acc + Number(t.capacity), 0);
  const occupiedCapacity = tables
    .filter((t) => t.status === 'occupied')
    .reduce((acc, t) => acc + Number(t.capacity), 0);

  const upcomingReservations = reservations.filter((r) => r.status === 'confirmed').length;
  const seatedReservations = reservations.filter((r) => r.status === 'seated').length;
  const completedReservations = reservations.filter((r) => r.status === 'completed').length;
  const totalCoversBooked = reservations
    .filter((r) => r.status !== 'cancelled' && r.status !== 'no_show')
    .reduce((acc, r) => acc + Number(r.party_size), 0);

  const avgWaitMins =
    waiting.length > 0
      ? Math.round(waiting.reduce((acc, w) => acc + Number(w.estimated_wait_mins), 0) / waiting.length)
      : 0;

  const zoneBreakdown = VALID_ZONES.map((zone) => {
    const zTables = tables.filter((t) => t.zone === zone);
    const zOccupied = zTables.filter((t) => t.status === 'occupied').length;
    const zAvailable = zTables.filter((t) => t.status === 'available').length;
    return {
      zone,
      total: zTables.length,
      occupied: zOccupied,
      available: zAvailable,
      occupancyPct: zTables.length > 0 ? Math.round((zOccupied / zTables.length) * 100) : 0
    };
  });

  res.json({
    date,
    totalTables,
    availableTables,
    occupiedTables,
    reservedTables,
    cleaningTables,
    totalCapacity,
    occupiedCapacity,
    occupancyRate: totalTables > 0 ? Math.round((occupiedTables / totalTables) * 100) : 0,
    upcomingReservations,
    seatedReservations,
    completedReservations,
    totalCoversBooked,
    activeWaitlist: waiting.length,
    avgWaitMins,
    zoneBreakdown
  });
});
