import { useEffect, useState } from 'react';

import { REMOTE_BASE_URL } from '@/constants/theme';

export type ScheduleEntry = {
  date: string; value: number; city?: string; number?: number; note?: string;
  /** 'premium' = registered Premium Prize Bonds (Rs 25,000 / 40,000); default 'national'. */
  type?: 'national' | 'premium';
};
export type Schedule = {
  year: number; updated: string; draws: ScheduleEntry[];
  source?: string; reference?: string; issued?: string; note?: string;
};

const bundled: Schedule[] = [require('../remote/schedule.json'), require('../remote/schedule-2027.json')];

/** Merges schedules by year; later lists win. */
function merge(base: Schedule[], extra: Schedule[]) {
  const byYear = new Map(base.map(s => [s.year, s]));
  for (const s of extra) if (s?.year && s.draws) byYear.set(s.year, s);
  return [...byYear.values()].sort((a, b) => a.year - b.year);
}

/**
 * All known yearly schedules, oldest first. REMOTE_BASE_URL/schedule.json (one schedule or a list)
 * replaces the bundled copy for each year it contains.
 */
export function useSchedules() {
  const [schedules, setSchedules] = useState<Schedule[]>(() => merge([], bundled));

  useEffect(() => {
    if (!REMOTE_BASE_URL) return;
    fetch(`${REMOTE_BASE_URL}/schedule.json`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(s => s && setSchedules(prev => merge(prev, Array.isArray(s) ? s : [s])))
      .catch(() => {});
  }, []);

  return schedules;
}
