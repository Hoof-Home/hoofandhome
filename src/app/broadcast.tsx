import { Stack } from 'expo-router';
import React, { useState } from 'react';

import { Body, Button, Card, Chip, Field, Row, Screen, Section, Toggle } from '@/components/ui';
import { useMe, useStore } from '@/data/store';
import { goBack } from '@/data/nav';
import { today, uid } from '@/data/util';
import { space } from '@/theme';
import { only } from '@/components/guards';

/** Yard owner messages every livery at once, or a chosen few. */
function Broadcast() {
  const { db, mutate } = useStore();
  const me = useMe();
  const owners = db.users.filter((u) => u.role === 'owner');
  const [to, setTo] = useState<string[]>(owners.map((o) => o.id));
  const [body, setBody] = useState('');
  const [post, setPost] = useState(false);

  const toggle = (id: string) => setTo((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));

  const send = () => {
    const text = body.trim();
    if (!text || !to.length) return;
    const now = new Date().toISOString();
    mutate((d) => {
      for (const ownerId of to) {
        let t = d.threads.find((x) => x.ownerId === ownerId);
        if (!t) {
          t = { id: uid('th'), ownerId, messages: [], lastReadByOwner: '', lastReadByYard: now };
          d.threads.push(t);
        }
        t.messages.push({ id: uid('m'), fromId: me.id, body: text, at: now, broadcast: to.length > 1 });
        t.lastReadByYard = now;
      }
      if (post) d.updates.push({ id: uid('up'), title: 'From the yard', body: text, date: today(), pinned: false });
    });
    goBack();
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Message liveries' }} />
      <Screen>
        <Section title={`To · ${to.length === owners.length ? 'everyone' : `${to.length} of ${owners.length}`}`}>
          <Row style={{ flexWrap: 'wrap', marginBottom: space.sm }}>
            <Chip
              label="Everyone"
              active={to.length === owners.length}
              onPress={() => setTo(to.length === owners.length ? [] : owners.map((o) => o.id))}
            />
            {owners.map((o) => (
              <Chip key={o.id} label={o.name} active={to.includes(o.id)} onPress={() => toggle(o.id)} />
            ))}
          </Row>
        </Section>
        <Field
          label="Message"
          multiline
          value={body}
          onChangeText={setBody}
          placeholder="e.g. Farrier is in on Thursday from 9am — please leave passports in the tack room."
        />
        <Toggle label="Also pin to the noticeboard" value={post} onChange={setPost} />
        <Card tone="moss" style={{ marginBottom: space.lg }}>
          <Body>Each person gets it in their own conversation with the yard, so replies stay private.</Body>
        </Card>
        <Button icon="send" label="Send" onPress={send} disabled={!body.trim() || !to.length} />
      </Screen>
    </>
  );
}

export default only(['yard'], Broadcast, 'messages');
