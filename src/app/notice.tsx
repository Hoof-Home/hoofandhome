import { Stack } from 'expo-router';
import React, { useState } from 'react';

import { Noticeboard } from '@/components/shared';
import { Button, Field, Screen, Section, Spacer, Toggle } from '@/components/ui';
import { useStore } from '@/data/store';
import { goBack } from '@/data/nav';
import { today, uid } from '@/data/util';
import { space } from '@/theme';

/** Post an update to the yard noticeboard, seen on every owner's home screen. */
export default function Notice() {
  const { db, mutate } = useStore();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [pinned, setPinned] = useState(false);

  const post = () => {
    if (!title.trim()) return;
    mutate((d) => {
      if (pinned) d.updates.forEach((u) => (u.pinned = false));
      d.updates.push({ id: uid('up'), title: title.trim(), body: body.trim(), date: today(), pinned });
    });
    goBack();
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Yard update' }} />
      <Screen>
        <Field label="Headline" value={title} onChangeText={setTitle} placeholder="e.g. Winter turnout" />
        <Field label="Details" multiline value={body} onChangeText={setBody} />
        <Toggle label="Pin to the top" value={pinned} onChange={setPinned} />
        <Button label="Post update" onPress={post} disabled={!title.trim()} />
        <Spacer h={space.xl} />
        <Section title="Current noticeboard">
          <Noticeboard db={db} />
        </Section>
      </Screen>
    </>
  );
}
