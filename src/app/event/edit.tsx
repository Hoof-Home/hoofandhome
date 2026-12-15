import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';

import { Button, Chips, DateField, Field, Screen, Toggle } from '@/components/ui';
import { useStore } from '@/data/store';
import { goBack } from '@/data/nav';
import type { EventKind, YardEvent } from '@/data/types';
import { addDays, formatDate, today, uid } from '@/data/util';
import { only } from '@/components/guards';

const KINDS = ['Competition', 'Clinic', 'Social', 'Yard'] as const;

function EditEvent() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { db, mutate, me } = useStore();
  const existing = db.events.find((e) => e.id === id);
  const [e, setE] = useState<YardEvent>(
    () =>
      existing ?? {
        id: uid('e'),
        title: '',
        kind: 'Competition',
        date: addDays(today(), 7),
        time: '10:00',
        location: db.yard.name,
        description: '',
      },
  );
  const [announce, setAnnounce] = useState(!existing);
  const set = <K extends keyof YardEvent>(k: K, v: YardEvent[K]) => setE((p) => ({ ...p, [k]: v }));

  const save = () => {
    if (!e.title.trim()) return;
    const now = new Date().toISOString();
    mutate((d) => {
      const i = d.events.findIndex((x) => x.id === e.id);
      if (i >= 0) d.events[i] = e;
      else d.events.push(e);
      if (announce && me) {
        d.updates.push({
          id: uid('up'),
          title: e.title,
          body: `${e.kind} on ${formatDate(e.date, { year: true })}${e.time ? ` at ${e.time}` : ''}. ${e.description ?? ''}`.trim(),
          date: today(),
          pinned: false,
        });
        for (const t of d.threads) {
          t.messages.push({
            id: uid('m'),
            fromId: me.id,
            body: `New in the yard diary: ${e.title} — ${formatDate(e.date)}${e.time ? `, ${e.time}` : ''}`,
            at: now,
            broadcast: true,
          });
          t.lastReadByYard = now;
        }
      }
    });
    goBack();
  };

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit event' : 'New event' }} />
      <Screen>
        <Field label="Title" value={e.title} onChangeText={(v) => set('title', v)} placeholder="e.g. Christmas show jumping" />
        <Chips label="Type" options={KINDS} value={e.kind} onChange={(v) => set('kind', v as EventKind)} />
        <DateField label="Date" value={e.date} onChange={(v) => set('date', v)} />
        <Field label="Time" value={e.time ?? ''} onChangeText={(v) => set('time', v)} placeholder="e.g. 10:00" />
        <Field label="Where" value={e.location ?? ''} onChangeText={(v) => set('location', v)} />
        <Field
          label="Details"
          multiline
          value={e.description ?? ''}
          onChangeText={(v) => set('description', v)}
          placeholder="Classes, prices, what to bring…"
        />
        {!existing && (
          <Toggle
            label="Tell all liveries"
            value={announce}
            onChange={setAnnounce}
            hint="Posts to the noticeboard and messages everyone."
          />
        )}
        <Button label={existing ? 'Save changes' : 'Add to diary'} onPress={save} disabled={!e.title.trim()} />
      </Screen>
    </>
  );
}

export default only(['yard'], EditEvent, 'events');
