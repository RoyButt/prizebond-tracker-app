import { useId } from 'react';
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

// Same shapes as scripts/make-icons.py (which renders the app icons).
const TICKET =
  'M -272,-210 H 272 A 48 48 0 0 1 320,-162 V -56 A 56 56 0 0 0 320,56 V 162 ' +
  'A 48 48 0 0 1 272,210 H -272 A 48 48 0 0 1 -320,162 V 56 A 56 56 0 0 0 -320,-56 ' +
  'V -162 A 48 48 0 0 1 -272,-210 Z';
const CHECK = 'M -125,5 L -35,95 L 150,-95';

function sparkle(x: number, y: number, r: number) {
  const k = r * 0.22;
  return `M ${x},${y - r} Q ${x + k},${y - k} ${x + r},${y} Q ${x + k},${y + k} ${x},${y + r} ` +
    `Q ${x - k},${y + k} ${x - r},${y} Q ${x - k},${y - k} ${x},${y - r} Z`;
}

/** The Prizebond-Tracker app logo: a gold prize bond ticket with a check mark on an emerald tile. */
export function Logo({ size = 48, tile = true }: { size?: number; tile?: boolean }) {
  // Gradient ids must be unique per instance: on web they're global to the page.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const bg = `lg-bg-${uid}`;
  const gold = `lg-gold-${uid}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024">
      <Defs>
        <LinearGradient id={bg} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#12A06F" />
          <Stop offset="1" stopColor="#044A35" />
        </LinearGradient>
        <LinearGradient id={gold} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FCE38A" />
          <Stop offset="0.55" stopColor="#E8B730" />
          <Stop offset="1" stopColor="#B98510" />
        </LinearGradient>
      </Defs>
      {tile ? <Rect width="1024" height="1024" rx="230" fill={`url(#${bg})`} /> : null}
      <G transform="translate(512 530) scale(0.95)">
        <G transform="rotate(-12)">
          <Path d={TICKET} fill="#00261A" opacity={0.3} transform="translate(0 22)" />
          <Path d={TICKET} fill={`url(#${gold})`} />
          <Rect x="-248" y="-150" width="496" height="300" rx="26" fill="none" stroke="#9A6E08"
            strokeWidth={8} strokeDasharray="22 16" opacity={0.55} />
          <Path d={CHECK} fill="none" stroke="#065F43" strokeWidth={72}
            strokeLinecap="round" strokeLinejoin="round" />
        </G>
        <Path d={sparkle(300, -300, 78)} fill="#FFFFFF" />
        <Path d={sparkle(-330, 270, 40)} fill="#FFFFFF" opacity={0.75} />
      </G>
    </Svg>
  );
}
