import { db } from './db.js';

export function getTodayDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function seedIfEmpty(force = false): void {
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM restaurant_tables').get() as { cnt: number };
  if (!force && countRow.cnt > 0) return;

  db.exec(`
    DELETE FROM reservations;
    DELETE FROM waitlist;
    DELETE FROM restaurant_tables;
  `);

  const nowIso = new Date().toISOString();
  const today = getTodayDate();

  const tables = [
    { number: 'T1', name: 'Window Two-Top', capacity: 2, zone: 'Main Dining', status: 'occupied', current_party: 'Aarav Mehta (2)' },
    { number: 'T2', name: 'Center Four-Top', capacity: 4, zone: 'Main Dining', status: 'available', current_party: null },
    { number: 'T3', name: 'Center Four-Top', capacity: 4, zone: 'Main Dining', status: 'reserved', current_party: 'Priya Sharma (4) · 19:00' },
    { number: 'T4', name: 'Chef View Six-Top', capacity: 6, zone: 'Main Dining', status: 'available', current_party: null },
    { number: 'T5', name: 'Celebration Eight-Top', capacity: 8, zone: 'Main Dining', status: 'available', current_party: null },
    { number: 'B1', name: 'Corner Booth', capacity: 4, zone: 'Booth', status: 'occupied', current_party: 'Vikram Rao (3)' },
    { number: 'B2', name: 'Velvet Booth', capacity: 4, zone: 'Booth', status: 'cleaning', current_party: null },
    { number: 'B3', name: 'VIP Lounge Booth', capacity: 6, zone: 'Booth', status: 'reserved', current_party: 'Neha Kapoor (5) · 19:30' },
    { number: 'P1', name: 'Garden Patio 2', capacity: 2, zone: 'Patio', status: 'available', current_party: null },
    { number: 'P2', name: 'Garden Patio 4', capacity: 4, zone: 'Patio', status: 'occupied', current_party: 'Rohan Joshi (4)' },
    { number: 'P3', name: 'Lantern Patio 4', capacity: 4, zone: 'Patio', status: 'available', current_party: null },
    { number: 'BAR1', name: 'High-Top Bar 2', capacity: 2, zone: 'Bar', status: 'available', current_party: null },
    { number: 'BAR2', name: 'Cocktail Counter 2', capacity: 2, zone: 'Bar', status: 'occupied', current_party: 'Samir Patel (2)' }
  ];

  const insertTable = db.prepare(`
    INSERT INTO restaurant_tables (number, name, capacity, zone, status, current_party, seated_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const tableIds: Record<string, number> = {};
  for (const t of tables) {
    const res = insertTable.run(
      t.number,
      t.name,
      t.capacity,
      t.zone,
      t.status,
      t.current_party,
      t.status === 'occupied' ? nowIso : null,
      nowIso
    );
    tableIds[t.number] = Number(res.lastInsertRowid);
  }

  const reservations = [
    {
      code: 'TF-1041',
      guest_name: 'Aarav Mehta',
      guest_phone: '9876543210',
      guest_email: 'aarav@example.com',
      party_size: 2,
      date: today,
      time_slot: '18:00',
      duration_minutes: 90,
      table_id: tableIds['T1'],
      zone_preference: 'Main Dining',
      status: 'seated',
      notes: 'Window seat preferred'
    },
    {
      code: 'TF-1042',
      guest_name: 'Priya Sharma',
      guest_phone: '9822011223',
      guest_email: 'priya@example.com',
      party_size: 4,
      date: today,
      time_slot: '19:00',
      duration_minutes: 90,
      table_id: tableIds['T3'],
      zone_preference: 'Main Dining',
      status: 'confirmed',
      notes: 'Anniversary dessert'
    },
    {
      code: 'TF-1043',
      guest_name: 'Neha Kapoor',
      guest_phone: '9811122334',
      guest_email: 'neha@example.com',
      party_size: 5,
      date: today,
      time_slot: '19:30',
      duration_minutes: 90,
      table_id: tableIds['B3'],
      zone_preference: 'Booth',
      status: 'confirmed',
      notes: 'High chair needed'
    },
    {
      code: 'TF-1044',
      guest_name: 'Kabir Verma',
      guest_phone: '9900112233',
      guest_email: 'kabir@example.com',
      party_size: 2,
      date: today,
      time_slot: '20:00',
      duration_minutes: 90,
      table_id: tableIds['P1'],
      zone_preference: 'Patio',
      status: 'confirmed',
      notes: ''
    },
    {
      code: 'TF-1045',
      guest_name: 'Ananya Iyer',
      guest_phone: '9765432109',
      guest_email: 'ananya@example.com',
      party_size: 4,
      date: today,
      time_slot: '20:30',
      duration_minutes: 90,
      table_id: tableIds['T2'],
      zone_preference: 'Any',
      status: 'confirmed',
      notes: 'Gluten-free menu inquiry'
    },
    {
      code: 'TF-1040',
      guest_name: 'Siddharth Nair',
      guest_phone: '9845098450',
      guest_email: 'sid@example.com',
      party_size: 2,
      date: today,
      time_slot: '17:00',
      duration_minutes: 90,
      table_id: tableIds['BAR1'],
      zone_preference: 'Bar',
      status: 'completed',
      notes: ''
    }
  ];

  const insertRes = db.prepare(`
    INSERT INTO reservations (
      code, guest_name, guest_phone, guest_email, party_size, date, time_slot,
      duration_minutes, table_id, zone_preference, status, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const r of reservations) {
    insertRes.run(
      r.code,
      r.guest_name,
      r.guest_phone,
      r.guest_email,
      r.party_size,
      r.date,
      r.time_slot,
      r.duration_minutes,
      r.table_id,
      r.zone_preference,
      r.status,
      r.notes,
      nowIso
    );
  }

  const waitlistEntries = [
    {
      guest_name: 'Devika Menon',
      guest_phone: '9833445566',
      party_size: 2,
      zone_preference: 'Patio',
      estimated_wait_mins: 10,
      status: 'waiting',
      notes: 'Prefers outdoor if possible'
    },
    {
      guest_name: 'Karan Malhotra',
      guest_phone: '9877665544',
      party_size: 4,
      zone_preference: 'Booth',
      estimated_wait_mins: 20,
      status: 'waiting',
      notes: 'Celebrating birthday'
    }
  ];

  const insertWait = db.prepare(`
    INSERT INTO waitlist (
      guest_name, guest_phone, party_size, zone_preference, estimated_wait_mins, status, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const w of waitlistEntries) {
    insertWait.run(
      w.guest_name,
      w.guest_phone,
      w.party_size,
      w.zone_preference,
      w.estimated_wait_mins,
      w.status,
      w.notes,
      nowIso
    );
  }
}
