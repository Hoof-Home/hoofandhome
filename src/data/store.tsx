import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { DB_VERSION, DEFAULT_PRICE_ITEMS, SEED_ARENAS, STAFF_USER, seed, seedBookings, seedLessons } from './seed';
import type { DB, User } from './types';
import { fixArticlePrefixes, today } from './util';

/**
 * Demo data store: the whole yard lives in one object, saved on the device.
 * Screens read `db` and change it with `mutate`. When a real backend (e.g. Supabase)
 * is added, this file is the one place that changes.
 */

const DB_KEY = 'hoofandhome:db';
const ME_KEY = 'hoofandhome:me';

type Store = {
  ready: boolean;
  db: DB;
  me: User | undefined;
  signIn: (userId: string) => void;
  signOut: () => void;
  mutate: (recipe: (draft: DB) => void) => void;
  resetDemo: () => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<DB>(() => seed());
  const [meId, setMeId] = useState<string | undefined>();
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        const [raw, me] = await Promise.all([AsyncStorage.getItem(DB_KEY), AsyncStorage.getItem(ME_KEY)]);
        if (raw) {
          const parsed = JSON.parse(raw) as DB;
          // Version 2 had no lessons: keep everything the person changed and add the lesson diary.
          if (parsed.version === 2) {
            parsed.lessons = seedLessons(today());
            parsed.yard = {
              ...parsed.yard,
              lessonPrice: 35,
              instructor: parsed.users.find((u) => u.role === 'yard')?.name ?? '',
            };
            parsed.version = 3;
          }
          // Version 3 let owners book the arena. Now only the yard blocks arena time, across three named arenas.
          if (parsed.version === 3) {
            parsed.yard = { ...parsed.yard, arenas: SEED_ARENAS, lessonArena: 'Indoor arena' };
            parsed.bookings = seedBookings(today());
            parsed.version = 4;
          }
          // Version 4 had no notifications or care requests.
          if (parsed.version === 4) {
            parsed.notifications = [];
            parsed.careRequests = [];
            if (!parsed.users.some((u) => u.role === 'staff')) parsed.users.splice(1, 0, STAFF_USER);
            // The price list gained categories and the basic clipping and grooming items.
            for (const s of parsed.services) s.category ??= 'Extras';
            for (const item of DEFAULT_PRICE_ITEMS) {
              if (!parsed.services.some((s) => s.name.toLowerCase() === item.name.toLowerCase())) {
                parsed.services.push({ ...item, id: parsed.services.some((s) => s.id === item.id) ? `${item.id}_2` : item.id });
              }
            }
            parsed.version = DB_VERSION;
          }
          if (parsed.version === DB_VERSION) {
            // Barns came after version 5: older saves get one barn per existing stable block.
            if (!parsed.yard.barns) parsed.yard.barns = [...new Set(parsed.stables.map((s) => s.block))];
            fixArticlePrefixes(parsed);
            // Winter and summer turnout came later: sample horses pick up their sample routine.
            if (parsed.horses.some((h) => !h.turnoutWinter && !h.turnoutSummer)) {
              const sample = seed().horses;
              for (const h of parsed.horses) {
                const x = sample.find((y) => y.id === h.id);
                if (x && !h.turnoutWinter && !h.turnoutSummer) {
                  h.turnoutWinter = x.turnoutWinter;
                  h.turnoutSummer = x.turnoutSummer;
                }
              }
            }
            // Worming came later: sample horses pick up their sample worming record.
            if (parsed.horses.some((h) => !h.worming)) {
              const sample = seed().horses;
              for (const h of parsed.horses) h.worming ??= sample.find((y) => y.id === h.id)?.worming ?? { wec: false };
            }
            // Emergency contacts became name and number, for owners and for each horse.
            {
              const sample = seed();
              for (const u of parsed.users) {
                if (!u.emergency && u.emergencyContact) {
                  const [name, phone = ''] = u.emergencyContact.split('·').map((x) => x.trim());
                  u.emergency = { name, phone };
                }
              }
              for (const h of parsed.horses) h.emergency ??= sample.horses.find((y) => y.id === h.id)?.emergency;
              parsed.yard.payment ??= sample.yard.payment;
            }
            // Tack notes became a peg number: sample horses pick up their sample peg.
            {
              const sample = seed().horses;
              for (const h of parsed.horses) h.tack.peg ??= sample.find((y) => y.id === h.id)?.tack.peg ?? '';
            }
            // Hay and haylage became tick boxes (a horse can have both).
            for (const h of parsed.horses) {
              const f = h.feeding.forage as unknown;
              if (typeof f === 'string') h.feeding.forage = [f as 'Hay' | 'Haylage'];
            }
            // Bedding came later: sample horses pick up their sample bedding.
            if (parsed.horses.some((h) => !h.bedding)) {
              const sample = seed().horses;
              for (const h of parsed.horses) {
                const x = sample.find((y) => y.id === h.id);
                h.bedding ??= x?.bedding ?? [];
                h.beddingOther ??= x?.beddingOther;
              }
            }
            // Contacts came later too: sample horses pick up their sample vet, farrier and physio.
            if (parsed.horses.some((h) => !h.contacts)) {
              const sample = seed().horses;
              for (const h of parsed.horses) h.contacts ??= sample.find((x) => x.id === h.id)?.contacts ?? {};
            }
            setDb(parsed);
          }
        }
        if (me) setMeId(me);
      } catch {
        // Corrupt storage: fall back to the sample yard.
      }
      loaded.current = true;
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(DB_KEY, JSON.stringify(db)).catch(() => {});
  }, [db]);

  const mutate = useCallback((recipe: (draft: DB) => void) => {
    setDb((prev) => {
      const draft = structuredClone(prev);
      recipe(draft);
      return draft;
    });
  }, []);

  const signIn = useCallback((id: string) => {
    setMeId(id);
    AsyncStorage.setItem(ME_KEY, id).catch(() => {});
  }, []);

  const signOut = useCallback(() => {
    setMeId(undefined);
    AsyncStorage.removeItem(ME_KEY).catch(() => {});
  }, []);

  const resetDemo = useCallback(() => setDb(seed()), []);

  const me = db.users.find((u) => u.id === meId);

  const value = useMemo(
    () => ({ ready, db, me, signIn, signOut, mutate, resetDemo }),
    [ready, db, me, signIn, signOut, mutate, resetDemo],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}

const SIGNED_OUT: User = { id: '', role: 'owner', name: '', email: '', phone: '' };

/** For screens that only make sense once signed in (the router keeps signed-out visitors on the welcome screen). */
export function useMe(): User {
  return useStore().me ?? SIGNED_OUT;
}
