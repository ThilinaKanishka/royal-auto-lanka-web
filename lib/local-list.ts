"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * A small list of slugs kept in the browser (localStorage), shared by every
 * component on the page and across tabs. Used for "Compare" and "Saved".
 */
export function createLocalList(storageKey: string, max: number) {
  const EVENT = `local-list:${storageKey}`;
  let cache: { raw: string | null; list: string[] } = { raw: null, list: [] };
  const EMPTY: string[] = [];

  function read(): string[] {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(storageKey);
    } catch {
      return EMPTY;
    }
    if (raw === cache.raw) return cache.list;
    let list: string[] = [];
    try {
      const parsed = JSON.parse(raw ?? "[]");
      if (Array.isArray(parsed)) list = parsed.filter((x): x is string => typeof x === "string").slice(0, max);
    } catch {}
    cache = { raw, list };
    return list;
  }

  function write(list: string[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(list.slice(0, max)));
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  }

  function subscribe(cb: () => void) {
    const onStorage = (e: StorageEvent) => e.key === storageKey && cb();
    window.addEventListener(EVENT, cb);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT, cb);
      window.removeEventListener("storage", onStorage);
    };
  }

  return function useLocalList() {
    const list = useSyncExternalStore(subscribe, read, () => EMPTY);
    const has = useCallback((slug: string) => list.includes(slug), [list]);
    /** Adds or removes; returns false when the list is full. */
    const toggle = useCallback((slug: string) => {
      const current = read();
      if (current.includes(slug)) {
        write(current.filter((s) => s !== slug));
        return true;
      }
      if (current.length >= max) return false;
      write([...current, slug]);
      return true;
    }, []);
    const remove = useCallback((slug: string) => write(read().filter((s) => s !== slug)), []);
    const clear = useCallback(() => write([]), []);
    const set = useCallback((slugs: string[]) => write(slugs), []);
    return { list, has, toggle, remove, clear, set, max };
  };
}

/** Vehicles ticked for comparison (up to 3). */
export const useCompareList = createLocalList("ral-compare", 3);
/** Saved (favourite) vehicles. */
export const useSavedList = createLocalList("ral-saved", 50);
