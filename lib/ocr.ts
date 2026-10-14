import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

type TextExtractor = { isSupported: boolean; extractTextFromImage: (path: string) => Promise<string[]> };

// Loaded optionally: the module is missing in Expo Go and on web, where importing
// expo-text-extractor directly would crash. It is present in real (EAS / dev) builds.
const native = Platform.OS === 'web' ? null : requireOptionalNativeModule<TextExtractor>('ExpoTextExtractor');

/** True when on-device text recognition (ML Kit / Apple Vision) is available. */
export const ocrSupported = !!native?.isSupported;

/** Reads text from a photo and returns every distinct 6-digit bond number in it, in reading order. */
export async function scanBondNumbers(uri: string): Promise<string[]> {
  if (!native) return [];
  const lines = await native.extractTextFromImage(uri.replace('file://', ''));
  const found: string[] = [];
  for (const line of lines) {
    // Bond numbers are printed as 6 digits, sometimes split like "758 760".
    const compact = line.replace(/(\d{3})\s(\d{3})(?!\d)/g, '$1$2');
    for (const m of compact.matchAll(/(?<!\d)\d{6}(?!\d)/g)) {
      if (!found.includes(m[0])) found.push(m[0]);
    }
  }
  return found;
}
