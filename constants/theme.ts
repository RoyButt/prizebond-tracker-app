import { useMemo } from 'react';
import { useColorScheme, useWindowDimensions } from 'react-native';

export const palette = {
  light: {
    bg: '#F3F6F4',
    surface: '#FFFFFF',
    surfaceAlt: '#EDF3F0',
    border: '#DFE7E3',
    text: '#10201A',
    muted: '#5E6E68',
    primary: '#0B7A55',
    primaryText: '#FFFFFF',
    primarySoft: '#E3F3EC',
    gold: '#C9971C',
    goldSoft: '#FFF5D6',
    goldText: '#7A5600',
    danger: '#C0392B',
    heroFrom: '#0E8A60',
    heroTo: '#04412F',
    reel: '#FFFFFF',
  },
  dark: {
    bg: '#0A1411',
    surface: '#121E1A',
    surfaceAlt: '#182822',
    border: '#22362E',
    text: '#EAF2EE',
    muted: '#8FA39B',
    primary: '#22B07D',
    primaryText: '#04130D',
    primarySoft: '#123227',
    gold: '#F0C24B',
    goldSoft: '#2B2410',
    goldText: '#F0C24B',
    danger: '#FF7A6B',
    heroFrom: '#0E7A55',
    heroTo: '#03281D',
    reel: '#F4F7F5',
  },
};

export type Theme = typeof palette.light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? palette.dark : palette.light;
}

/** Builds a StyleSheet from the current theme, rebuilt only when the theme changes. */
export function useStyles<T>(factory: (c: Theme) => T): T {
  const c = useTheme();
  return useMemo(() => factory(c), [c, factory]);
}

export const MAX_WIDTH = 860;
export const radius = { sm: 8, md: 12, lg: 18, pill: 999 };
export const mono = { fontFamily: 'SpaceMono' } as const;

/** Screen width info for responsive layouts; content is capped at MAX_WIDTH and centred. */
export function useLayout() {
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, MAX_WIDTH) - 32;
  return { width, contentWidth, isWide: width >= 760 };
}

export const APP_NAME = 'Prizebond-Tracker Pakistan';
export const SPONSOR = { name: 'AnchorSofts', tagline: 'AI · Web · Mobile · Fintech', url: 'https://anchorsofts.com' };

// Where the app looks for schedule.json and draws-update.json.
// Upload the files in /remote to any public static host (e.g. GitHub raw) and paste the folder URL here.
// Leave empty to use only the copies bundled with the app.
export const REMOTE_BASE_URL = 'https://roybutt.github.io/prizebond-tracker/data';

export function rupees(n: number) {
  return 'Rs ' + n.toLocaleString('en-PK');
}

/** Short amount for small tiles: Rs 7.5 Lac, Rs 3 Crore, Rs 1,250. */
export function compactRupees(n: number) {
  const fmt = (x: number) => String(Number(x.toFixed(2)));
  if (n >= 1e7) return `Rs ${fmt(n / 1e7)} Crore`;
  if (n >= 1e5) return `Rs ${fmt(n / 1e5)} Lac`;
  return rupees(n);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Sep 2026" — always three-letter months so it fits small tiles. */
export function monthYear(iso: string) {
  return `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
}

/** Today's date as YYYY-MM-DD in the phone's own time zone. */
export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Whole days from today to an ISO date (negative = in the past). */
export function daysUntil(iso: string) {
  return Math.round((new Date(iso + 'T00:00:00').getTime() - new Date(todayIso() + 'T00:00:00').getTime()) / 86400000);
}

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December'];

export function niceDate(iso: string) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
