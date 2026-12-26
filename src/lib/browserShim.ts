// The website's data code (src/shared) uses a few browser things: localStorage,
// sessionStorage, window.location and history. This file gives the phone the same
// things, so that code runs unchanged. Values are kept in phone storage.
import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'web_ls:';
const memory = new Map<string, string>();

function makeStorage(persist: boolean): Storage {
  return {
    get length() {
      return memory.size;
    },
    key: (i: number) => Array.from(memory.keys())[i] ?? null,
    getItem: (k: string) => (memory.has(k) ? memory.get(k)! : null),
    setItem: (k: string, v: string) => {
      memory.set(k, String(v));
      if (persist) void AsyncStorage.setItem(PREFIX + k, String(v));
    },
    removeItem: (k: string) => {
      memory.delete(k);
      if (persist) void AsyncStorage.removeItem(PREFIX + k);
    },
    clear: () => {
      memory.clear();
    },
  } as Storage;
}

const g: any = globalThis as any;
if (Platform_isNative()) {
  // On phones `window` already exists and can't be replaced (setting it closes the app).
  if (typeof g.window === 'undefined') {
    try {
      g.window = g;
    } catch {}
  }
  setIfMissing(g, 'localStorage', makeStorage(true), true);
  setIfMissing(g, 'sessionStorage', makeStorage(false), true);
  // Expo already makes window.location from the "origin" in app.json, and it can't be
  // replaced (setting it throws and closes the app). Only fill it in when it is missing.
  if (!g.window.location) {
    try {
      Object.defineProperty(g.window, 'location', {
        configurable: true,
        value: { origin: 'https://zivofly.app', href: 'https://zivofly.app/', pathname: '/', search: '', hash: '' },
      });
    } catch {}
  }
  setIfMissing(g.window, 'history', { replaceState() {}, pushState() {} });
  setIfMissing(g.window, 'addEventListener', () => {});
  setIfMissing(g.window, 'removeEventListener', () => {});
}

// Some globals are read-only on phones; setting them throws and closes the app.
function setIfMissing(obj: any, key: string, value: any, always = false) {
  if (!always && obj[key]) return;
  try {
    obj[key] = value;
  } catch {}
}

function Platform_isNative() {
  return typeof document === 'undefined';
}

/** Load saved values into memory. Call once before the first screen shows. */
export async function loadBrowserStorage(): Promise<void> {
  if (!Platform_isNative()) return;
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX));
  const pairs = await AsyncStorage.multiGet(keys);
  for (const [k, v] of pairs) if (v != null) memory.set(k.slice(PREFIX.length), v);
}
