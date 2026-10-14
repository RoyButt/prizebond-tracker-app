import { useSQLiteContext } from 'expo-sqlite';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { checkBond, onDataUpdated, Win } from '@/lib/db';
import { useMyBonds } from '@/lib/myBonds';
import { createStore } from '@/lib/store';

/** A win on one of the user's saved bonds/packets. `isNew` until the user marks it as seen. */
export type MyWin = Win & { bondId: string; owner: string; key: string; isNew: boolean };

type WinsState = {
  wins: MyWin[];
  byBond: Record<string, MyWin[]>;
  /** Distinct new winning numbers (a number in two overlapping packets counts once). */
  newCount: number;
  ready: boolean;
  markAllSeen: () => void;
};

// Keys ("drawId|bondNumber") of wins the user has already seen, kept on this device.
const seenStore = createStore<string[]>('seen-wins-v1', []);

const WinsContext = createContext<WinsState>({
  wins: [], byBond: {}, newCount: 0, ready: false, markAllSeen: () => {},
});

export function useMyWins() {
  return useContext(WinsContext);
}

/** Checks every saved bond against the database, again whenever bonds or draw data change. */
export function WinsProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const { bonds, loaded: bondsLoaded } = useMyBonds();
  const [seen, seenLoaded] = seenStore.useValue();
  const [found, setFound] = useState<Omit<MyWin, 'isNew'>[] | null>(null);
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => onDataUpdated(() => setDataVersion(v => v + 1)), []);

  useEffect(() => {
    if (!bondsLoaded) return;
    let cancelled = false;
    (async () => {
      const all: Omit<MyWin, 'isNew'>[] = [];
      for (const b of bonds) {
        for (const w of await checkBond(db, b)) {
          all.push({ ...w, bondId: b.id, owner: b.label, key: `${w.draw_id}|${w.bond_number}` });
        }
      }
      all.sort((a, b) => b.date.localeCompare(a.date) || a.prize - b.prize);
      if (!cancelled) setFound(all);
    })();
    return () => { cancelled = true; };
  }, [db, bonds, bondsLoaded, dataVersion]);

  const value = useMemo<WinsState>(() => {
    const seenSet = new Set(seen);
    const wins = (found ?? []).map(w => ({ ...w, isNew: !seenSet.has(w.key) }));
    const byBond: Record<string, MyWin[]> = {};
    for (const w of wins) (byBond[w.bondId] ??= []).push(w);
    const newKeys = new Set(wins.filter(w => w.isNew).map(w => w.key));
    return {
      wins,
      byBond,
      newCount: seenLoaded ? newKeys.size : 0,
      ready: found !== null && seenLoaded,
      markAllSeen: () => { seenStore.save([...new Set([...seen, ...wins.map(w => w.key)])]); },
    };
  }, [found, seen, seenLoaded]);

  return <WinsContext.Provider value={value}>{children}</WinsContext.Provider>;
}
