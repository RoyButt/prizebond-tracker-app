import { useEffect, useState } from 'react';

import { REMOTE_BASE_URL } from '@/constants/theme';

export type ScheduleEntry = {
  date: string; value: number; city: string; note?: string;
  /** 'premium' = registered Premium Prize Bonds (Rs 25,000 / 40,000); default 'national'. */
  type?: 'national' | 'premium';
};
export type Schedule = {
  year: number; updated: string; draws: ScheduleEntry[];
  source?: string; reference?: string; issued?: string; note?: string;
};

const bundled: Schedule = require('../remote/schedule.json');

/** The bundled schedule, replaced by REMOTE_BASE_URL/schedule.json when it can be fetched. */
export function useSchedule() {
  const [schedule, setSchedule] = useState<Schedule>(bundled);

  useEffect(() => {
    if (!REMOTE_BASE_URL) return;
    fetch(`${REMOTE_BASE_URL}/schedule.json`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(s => s?.draws && setSchedule(s))
      .catch(() => {});
  }, []);

  return schedule;
}
