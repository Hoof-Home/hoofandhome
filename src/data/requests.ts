import { on } from './features';
import { notifyRequestOutcome } from './notify';
import type { DB } from './types';
import { careLabel, horseWhere } from './util';

/** Tick or untick an owner request (care or extra service). Ticking a care request tells the owner it's done. */
export function setRequestDone(d: DB, id: string, done: boolean, by: string) {
  const care = d.careRequests.find((r) => r.id === id);
  if (care) {
    if (done) {
      care.status = 'Done';
      care.handledBy = by;
      care.handledAt = new Date().toISOString();
      notifyRequestOutcome(d, care);
    } else {
      care.status = 'Sent';
      care.handledBy = undefined;
      care.handledAt = undefined;
    }
    return;
  }
  const service = d.serviceRequests.find((r) => r.id === id);
  if (service) service.status = done ? 'Done' : 'Confirmed';
}

/** Save the yard's private note on a request. */
export function setYardNote(d: DB, id: string, note: string) {
  const r = d.careRequests.find((x) => x.id === id) ?? d.serviceRequests.find((x) => x.id === id);
  if (r) r.yardNote = note.trim() || undefined;
}

export type RequestItem = {
  where?: string;
  id: string;
  horse: string;
  owner: string;
  what: string;
  done: boolean;
  notDone: boolean;
  status: string;
  note?: string;
  ownerNotes?: string;
};

/** Every owner request for one day, care requests and extra services. */
export function requestsOn(db: DB, date: string): RequestItem[] {
  const horse = (id: string) => db.horses.find((h) => h.id === id)?.name ?? 'Horse';
  const owner = (id: string) => db.users.find((u) => u.id === id)?.name ?? 'Owner';
  const care: RequestItem[] = (on(db, 'requests') ? db.careRequests : [])
    .filter((r) => r.date === date)
    .map((r) => ({
      id: r.id,
      horse: horse(r.horseId),
      where: horseWhere(db, r.horseId),
      owner: owner(r.ownerId),
      what: careLabel(r),
      done: r.status === 'Done',
      notDone: r.status === 'Not done',
      status: r.status === 'Sent' ? 'To do' : r.status,
      note: r.yardNote,
    }));
  const services: RequestItem[] = (on(db, 'services') ? db.serviceRequests : [])
    .filter((r) => r.date === date)
    .map((r) => ({
      id: r.id,
      horse: horse(r.horseId),
      where: horseWhere(db, r.horseId),
      owner: owner(r.ownerId),
      what: db.services.find((s) => s.id === r.serviceId)?.name ?? 'Extra service',
      done: r.status === 'Done',
      notDone: false,
      status: r.status === 'Done' ? 'Done' : 'To do',
      note: r.yardNote,
      ownerNotes: r.notes,
    }));
  return [...care, ...services].sort((a, b) => (a.horse < b.horse ? -1 : 1));
}
