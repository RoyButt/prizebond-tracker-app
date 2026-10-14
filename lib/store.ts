import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

/**
 * A small persisted value on this device (AsyncStorage), shared by every screen that uses it.
 * `useValue()` returns [value, loaded]; `loaded` is false until the stored copy has been read.
 */
export function createStore<T>(key: string, initial: T) {
  let cache: T | null = null;
  const listeners = new Set<(v: T) => void>();

  async function load(): Promise<T> {
    if (cache === null) {
      try {
        const raw = await AsyncStorage.getItem(key);
        cache = raw ? JSON.parse(raw) : initial;
      } catch {
        cache = initial;
      }
    }
    return cache as T;
  }

  async function save(next: T) {
    cache = next;
    listeners.forEach(l => l(next));
    await AsyncStorage.setItem(key, JSON.stringify(next));
  }

  function useValue(): [T, boolean] {
    const [value, setValue] = useState<T | null>(cache);

    useEffect(() => {
      load().then(setValue);
      listeners.add(setValue);
      return () => { listeners.delete(setValue); };
    }, []);

    return [value ?? initial, value !== null];
  }

  return { load, save, useValue };
}
