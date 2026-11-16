import type { SQLiteDatabase } from 'expo-sqlite';

import { REMOTE_BASE_URL } from '@/constants/theme';

// Bump the name whenever assets/prizebond.db is rebuilt, so phones copy the new file.
export const DB_NAME = 'prizebond-v4.db';

export type BondType = { id: number; value: number; first_prize: number; second_prize: number; third_prize: number };

export type Win = {
  bond_number: string;
  prize: number;
  amount: number;
  draw_id: number;
  draw_number: number;
  date: string;
  city: string;
  value: number;
};

export type DrawRow = {
  id: number;
  draw_number: number;
  date: string;
  city: string;
  value: number;
  first: string | null;
};

const WIN_SELECT = `
  SELECT p.bond_number, p.prize, d.id AS draw_id, d.draw_number, d.date, d.city, b.value,
    CASE p.prize WHEN 1 THEN b.first_prize WHEN 2 THEN b.second_prize ELSE b.third_prize END AS amount
  FROM prizes p
  JOIN draws d ON d.id = p.draw_id
  JOIN bond_types b ON b.id = d.bond_type_id`;

export const PRIZE_NAME: Record<number, string> = { 1: '1st Prize', 2: '2nd Prize', 3: '3rd Prize' };

/** Pads to 6 digits and drops series letters, e.g. "58244h" -> "058244". */
export function normalize(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  if (!digits || digits.length > 6) return null;
  return digits.padStart(6, '0');
}

/**
 * Turns one search entry into a number range, the way bonds are sold:
 * 6 digits = one bond, 5 digits = a ten ("54010" -> 540101–540110),
 * 4 digits = a packet of 100 ("5401" -> 540101–540200), 1–3 digits = every number starting with them
 * ("12" -> 120000–129999). "540101-540250" is also accepted.
 */
export function parseLookup(input: string): { start: string; end: string; prefix?: string } | null {
  const range = input.match(/^\s*(\d{6})\s*(?:-|–|to)\s*(\d{6})\s*$/i);
  if (range) return range[1] <= range[2] ? { start: range[1], end: range[2] } : { start: range[2], end: range[1] };
  const digits = input.replace(/\D/g, '');
  const pad = (n: number) => String(Math.min(n, 999999)).padStart(6, '0');
  if (digits.length === 6) return { start: digits, end: digits };
  if (digits.length === 5) return { start: pad(+digits * 10 + 1), end: pad(+digits * 10 + 10) };
  if (digits.length === 4) return { start: pad(+digits * 100 + 1), end: pad(+digits * 100 + 100) };
  if (digits.length >= 1 && digits.length <= 3) {
    return { start: digits.padEnd(6, '0'), end: digits.padEnd(6, '9'), prefix: digits };
  }
  return null;
}

export type Stats = { draws: number; numbers: number; first: string; latest: string; updated: string | null };

export function stats(db: SQLiteDatabase) {
  return db.getFirstAsync<Stats>(
    `SELECT (SELECT COUNT(*) FROM draws) AS draws, (SELECT COUNT(*) FROM prizes) AS numbers,
       (SELECT MIN(date) FROM draws) AS first, (SELECT MAX(date) FROM draws) AS latest,
       (SELECT value FROM meta WHERE key = 'updated') AS updated`);
}

export type Coverage = { value: number; draws: number; first: string; latest: string; draw_number: number };

/** For each denomination: how many draws are stored and the most recent one. */
export function coverage(db: SQLiteDatabase) {
  return db.getAllAsync<Coverage>(
    `SELECT b.value, COUNT(*) AS draws, MIN(d.date) AS first, MAX(d.date) AS latest,
       (SELECT draw_number FROM draws WHERE bond_type_id = b.id ORDER BY date DESC LIMIT 1) AS draw_number
     FROM draws d JOIN bond_types b ON b.id = d.bond_type_id
     GROUP BY b.id ORDER BY b.value`);
}

/** Draw ids keyed by "date|value", for linking schedule entries to their stored results. */
export async function drawIdsByDate(db: SQLiteDatabase, year: number) {
  const rows = await db.getAllAsync<{ id: number; date: string; value: number }>(
    `SELECT d.id, d.date, b.value FROM draws d JOIN bond_types b ON b.id = d.bond_type_id
     WHERE substr(d.date, 1, 4) = ?`, [String(year)]);
  return Object.fromEntries(rows.map(r => [`${r.date}|${r.value}`, r.id]));
}

export function bondTypes(db: SQLiteDatabase) {
  return db.getAllAsync<BondType>('SELECT * FROM bond_types ORDER BY value');
}

/** All wins for numbers between start and end (inclusive), optionally for one denomination. */
export function checkRange(db: SQLiteDatabase, start: string, end: string, value?: number) {
  const [lo, hi] = start <= end ? [start, end] : [end, start];
  return db.getAllAsync<Win>(
    `${WIN_SELECT} WHERE p.bond_number BETWEEN ? AND ? ${value ? 'AND b.value = ?' : ''}
     ORDER BY d.date DESC, p.prize`,
    value ? [lo, hi, value] : [lo, hi],
  );
}

/** All wins for a list of separate bond numbers, optionally for one denomination. */
export async function checkNumbers(db: SQLiteDatabase, numbers: string[], value?: number) {
  const out: Win[] = [];
  for (let i = 0; i < numbers.length; i += 400) {
    const chunk = numbers.slice(i, i + 400);
    out.push(...await db.getAllAsync<Win>(
      `${WIN_SELECT} WHERE p.bond_number IN (${chunk.map(() => '?').join(',')}) ${value ? 'AND b.value = ?' : ''}
       ORDER BY d.date DESC, p.prize`,
      value ? [...chunk, value] : chunk));
  }
  return out;
}

/** Wins for a saved bond, packet or list. */
export function checkBond(db: SQLiteDatabase, b: { start: string; end: string; value?: number; numbers?: string[] }) {
  return b.numbers ? checkNumbers(db, b.numbers, b.value) : checkRange(db, b.start, b.end, b.value);
}

/**
 * Parses pasted text into single bonds and packet ranges: "758760", "944801-944900", "123401 to 123500".
 * Entries may be separated by new lines, commas or semicolons; series letters are ignored.
 */
export function parseBulk(text: string) {
  const singles = new Set<string>();
  const ranges: [string, string][] = [];
  const skipped: string[] = [];
  for (const raw of text.split(/[\n,;]+/)) {
    const entry = raw.trim();
    if (!entry) continue;
    const range = entry.match(/^([0-9]{1,6})[a-zA-Z]*\s*(?:-|–|to|TO|To)\s*([0-9]{1,6})[a-zA-Z]*$/);
    if (range) {
      const [a, b] = [range[1].padStart(6, '0'), range[2].padStart(6, '0')];
      ranges.push(a <= b ? [a, b] : [b, a]);
      continue;
    }
    // A line may hold several numbers separated by spaces.
    const tokens = entry.split(/\s+/);
    if (tokens.every(t => /^[0-9]{1,6}[a-zA-Z]*$/.test(t))) {
      tokens.forEach(t => singles.add(t.replace(/\D/g, '').padStart(6, '0')));
    } else {
      skipped.push(entry);
    }
  }
  return { singles: [...singles].sort(), ranges, skipped };
}

export function listDraws(db: SQLiteDatabase, value?: number, year?: string) {
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (value) { where.push('b.value = ?'); args.push(value); }
  if (year) { where.push("substr(d.date, 1, 4) = ?"); args.push(year); }
  return db.getAllAsync<DrawRow>(
    `SELECT d.id, d.draw_number, d.date, d.city, b.value,
       (SELECT group_concat(bond_number, ', ') FROM prizes WHERE draw_id = d.id AND prize = 1) AS first
     FROM draws d JOIN bond_types b ON b.id = d.bond_type_id
     ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
     ORDER BY d.date DESC, b.value`,
    args,
  );
}

export async function years(db: SQLiteDatabase) {
  const rows = await db.getAllAsync<{ y: string }>(
    'SELECT DISTINCT substr(date, 1, 4) AS y FROM draws ORDER BY y DESC');
  return rows.map(r => r.y);
}

export function drawInfo(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<DrawRow & BondType>(
    `SELECT d.id, d.draw_number, d.date, d.city, b.value, b.first_prize, b.second_prize, b.third_prize
     FROM draws d JOIN bond_types b ON b.id = d.bond_type_id WHERE d.id = ?`, [id]);
}

export function drawNumbers(db: SQLiteDatabase, id: number) {
  return db.getAllAsync<{ bond_number: string; prize: number }>(
    'SELECT bond_number, prize FROM prizes WHERE draw_id = ? ORDER BY prize, bond_number', [id]);
}

/** How often each digit 0-9 has appeared in winning numbers (all positions). */
export async function digitFrequency(db: SQLiteDatabase) {
  const parts = [1, 2, 3, 4, 5, 6]
    .map(i => `SELECT substr(bond_number, ${i}, 1) AS d FROM prizes`).join(' UNION ALL ');
  const rows = await db.getAllAsync<{ d: string; n: number }>(
    `SELECT d, COUNT(*) AS n FROM (${parts}) GROUP BY d ORDER BY d`);
  return rows.map(r => ({ digit: Number(r.d), count: r.n }));
}

export type Freq = { key: string; count: number };

/** Winning numbers grouped by their first `n` digits, most frequent first. */
export function prefixFrequency(db: SQLiteDatabase, n: number) {
  return db.getAllAsync<Freq>(
    `SELECT substr(bond_number, 1, ${n}) AS key, COUNT(*) AS count FROM prizes
     GROUP BY key ORDER BY count DESC, key`);
}

/** How many winning numbers start with `prefix`, and how many of those were 1st / 2nd prizes. */
export function prefixWins(db: SQLiteDatabase, prefix: string) {
  return db.getFirstAsync<{ total: number; first: number; second: number; latest: string | null }>(
    `SELECT COUNT(*) AS total, COALESCE(SUM(p.prize = 1), 0) AS first, COALESCE(SUM(p.prize = 2), 0) AS second,
       MAX(d.date) AS latest
     FROM prizes p JOIN draws d ON d.id = p.draw_id
     WHERE p.bond_number BETWEEN ? AND ?`,
    [prefix.padEnd(6, '0'), prefix.padEnd(6, '9')]);
}

type Update = {
  generated: string;
  bond_types: (BondType & { first_count: number; second_count: number; third_count: number })[];
  draws: { id: number; draw_number: number; bond_type_id: number; city: string; date: string }[];
  prizes: [string, number, number][];
};

const dataListeners = new Set<() => void>();

/** Subscribe to "new draws were added to the database"; returns an unsubscribe function. */
export function onDataUpdated(listener: () => void) {
  dataListeners.add(listener);
  return () => { dataListeners.delete(listener); };
}

/** Pulls new draws published to REMOTE_BASE_URL/draws-update.json into the local database. */
export async function applyRemoteUpdate(db: SQLiteDatabase) {
  if (!REMOTE_BASE_URL) return 0;
  const res = await fetch(`${REMOTE_BASE_URL}/draws-update.json`, { cache: 'no-store' });
  if (!res.ok) return 0;
  const u: Update = await res.json();
  await db.withTransactionAsync(async () => {
    for (const t of u.bond_types) {
      await db.runAsync('INSERT OR IGNORE INTO bond_types VALUES (?,?,?,?,?,?,?,?)',
        [t.id, t.value, t.first_prize, t.second_prize, t.third_prize, t.first_count, t.second_count, t.third_count]);
    }
    for (const d of u.draws) {
      await db.runAsync('INSERT OR IGNORE INTO draws VALUES (?,?,?,?,?)',
        [d.id, d.draw_number, d.bond_type_id, d.city, d.date]);
    }
    for (const p of u.prizes) {
      await db.runAsync('INSERT OR IGNORE INTO prizes VALUES (?,?,?)', p);
    }
    if (u.draws.length) {
      await db.runAsync("INSERT OR REPLACE INTO meta VALUES ('updated', ?)", [u.generated]);
    }
  });
  if (u.draws.length) dataListeners.forEach(l => l());
  return u.draws.length;
}
