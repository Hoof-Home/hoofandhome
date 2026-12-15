import { DB_VERSION, DEFAULT_PRICE_ITEMS, SEED_ARENAS, seed } from './seed';
import type { Account, DB, User } from './types';
import { setStableCount, uid } from './util';

/**
 * Many yards, each with its own data (horses, stables, diary, invoices…), and the people who sign in to them.
 * In this demo they all live on the device; with a server, each yard would be its own set of records and
 * joining by code would be a server call. Nothing here touches storage: store.tsx does that.
 */
export type World = { yards: DB[]; accounts: Account[] };

/** How a code is written and compared: capitals, digits and hyphens, no spaces. */
export function normalizeCode(code: string): string {
  return code
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9-]/g, '');
}

/** Why a code can't be used, or undefined when it's fine. `yardId` is the yard it's for (its own code doesn't clash). */
export function codeProblem(world: World, code: string, yardId?: string): string | undefined {
  const c = normalizeCode(code);
  if (c.length < 4) return 'Use at least 4 letters or numbers.';
  if (c.length > 16) return 'Keep it to 16 characters or fewer.';
  if (world.yards.some((y) => y.yard.id !== yardId && y.yard.code === c))
    return 'Another yard already uses that code. Try another.';
  return undefined;
}

/** A fresh code from the yard's name, e.g. "Oakfield Livery" → "OAKFIELD-4821", that no other yard uses. */
export function makeCode(world: World, yardName: string, yardId?: string): string {
  const word =
    normalizeCode(yardName.replace(/^(the|a|an)\s+/i, '').split(/\s+/)[0] ?? '')
      .replace(/-/g, '')
      .slice(0, 8) || 'YARD';
  for (;;) {
    const c = `${word}-${Math.floor(1000 + Math.random() * 9000)}`;
    if (!codeProblem(world, c, yardId)) return c;
  }
}

/** The yard a code opens, if any. */
export function yardByCode(world: World, code: string): DB | undefined {
  const c = normalizeCode(code);
  return c ? world.yards.find((y) => y.yard.code === c) : undefined;
}

/** The yards a person belongs to, with their role in each. */
export function yardsOf(world: World, accountId: string): { id: string; name: string; role: User['role'] }[] {
  return world.yards.flatMap((y) => {
    const u = y.users.find((x) => x.id === accountId);
    return u ? [{ id: y.yard.id, name: y.yard.name, role: u.role }] : [];
  });
}

/** A new, empty yard with sensible starting settings and one barn of ten stables. */
export function blankYard(world: World, name: string, owner: Account): DB {
  const sample = seed();
  const id = uid('y');
  const d: DB = {
    version: DB_VERSION,
    yard: {
      ...sample.yard,
      id,
      code: makeCode(world, name, id),
      name: name.trim(),
      address: '',
      about: '',
      arenas: SEED_ARENAS,
      instructor: owner.name,
      barns: ['Main Barn'],
      features: undefined,
      payment: {},
    },
    users: [{ ...owner, role: 'yard' }],
    horses: [],
    stables: [],
    paddocks: [],
    visits: [],
    bookings: [],
    lessons: [],
    notifications: [],
    careRequests: [],
    events: [],
    updates: [],
    threads: [],
    services: DEFAULT_PRICE_ITEMS.map((s) => ({ ...s })),
    serviceRequests: [],
    invoices: [],
    payments: [],
  };
  setStableCount(d, 'Main Barn', 10);
  return d;
}

/** Puts a person into a yard as a horse owner, and lets the yard owner know. Does nothing if they're already there. */
export function addOwner(yard: DB, person: Account): void {
  if (yard.users.some((u) => u.id === person.id)) return;
  yard.users.push({ ...person, role: 'owner' });
  for (const u of yard.users.filter((x) => x.role === 'yard')) {
    yard.notifications.unshift({
      id: uid('n'),
      userId: u.id,
      kind: 'join',
      key: `join:${person.id}`,
      title: `${person.name} joined ${yard.yard.name}`,
      body: 'They signed up with your yard code. They can add their horses now; you set the livery, stable and field.',
      at: new Date().toISOString(),
      href: '/yard-settings?tab=Users',
      read: false,
      delivered: false,
    });
  }
}

/** The people who can sign in, built from the yards' user lists (used when there's no saved list). */
export function accountsFrom(yards: DB[]): Account[] {
  const seen = new Map<string, Account>();
  for (const y of yards)
    for (const u of y.users) if (!seen.has(u.id)) seen.set(u.id, { id: u.id, name: u.name, email: u.email, phone: u.phone });
  return [...seen.values()];
}

/** The sample world: Willowbrook Farm, full of sample data, and a second, newer yard to show owners only see their own. */
export function seedWorld(): World {
  const willowbrook = seed();
  const sam: Account = { id: 'u_sam', name: 'Sam Turner', email: 'sam@oakfield.example', phone: '07700 900400' };
  const base: World = { yards: [willowbrook], accounts: [] };
  const oakfield = blankYard(base, 'Oakfield Livery', sam);
  oakfield.yard.id = 'y_oakfield';
  oakfield.yard.code = 'OAKFIELD';
  oakfield.yard.address = 'Mill Road, Oakfield, Berkshire';
  oakfield.yard.about = 'A quiet DIY and part livery yard with hacking straight off the yard.';
  oakfield.users.push({ id: 'u_ella', role: 'owner', name: 'Ella Price', email: 'ella@example.com', phone: '07700 900401' });
  oakfield.notifications = [];
  const yards = [willowbrook, oakfield];
  return { yards, accounts: accountsFrom(yards) };
}
