import { useCallback } from 'react';

import { createStore } from '@/lib/store';

/**
 * Bonds the user owns: a single bond (start === end), a packet/range, or a list of separate
 * numbers (`numbers`, from bulk add or a camera scan; start/end are then its lowest and highest).
 */
export type MyBond = { id: string; label: string; start: string; end: string; value?: number; numbers?: string[] };

export function bondCount(b: MyBond) {
  return b.numbers ? b.numbers.length : Number(b.end) - Number(b.start) + 1;
}

const store = createStore<MyBond[]>('my-bonds-v1', []);

export function useMyBonds() {
  const [bonds, loaded] = store.useValue();

  const add = useCallback(async (...items: Omit<MyBond, 'id'>[]) => {
    const stamp = Date.now().toString(36);
    const added = items.map((b, i) => ({ ...b, id: `${stamp}-${i}` }));
    await store.save([...added, ...(await store.load())]);
  }, []);

  const remove = useCallback(async (id: string) => {
    await store.save((await store.load()).filter(b => b.id !== id));
  }, []);

  return { bonds, loaded, add, remove };
}
