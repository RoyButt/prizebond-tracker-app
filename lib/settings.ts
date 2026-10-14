import { useCallback } from 'react';

import { createStore } from '@/lib/store';

export type Lang = 'en' | 'ur';
/** Pakistan withholding tax on prize money: filers are on FBR's Active Taxpayer List (ATL). */
export type TaxStatus = 'filer' | 'nonfiler';
export type Settings = { lang: Lang; tax: TaxStatus };

const store = createStore<Settings>('settings-v1', { lang: 'en', tax: 'nonfiler' });

export function useSettings() {
  const [settings, loaded] = store.useValue();
  const update = useCallback(async (patch: Partial<Settings>) => {
    await store.save({ ...(await store.load()), ...patch });
  }, []);
  return { settings, loaded, update };
}

// Section 156, Income Tax Ordinance 2001 — final tax on prize bond winnings.
// Rates for FY 2025-26, unchanged by the Finance Act 2026-27. Update here if FBR changes them.
export const TAX_RATE: Record<TaxStatus, number> = { filer: 0.15, nonfiler: 0.3 };

export function afterTax(amount: number, tax: TaxStatus) {
  return Math.round(amount * (1 - TAX_RATE[tax]));
}
