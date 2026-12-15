import { Stack } from 'expo-router';
import React from 'react';

import { only } from '@/components/guards';
import { Card, Screen, Small, Toggle } from '@/components/ui';
import { FEATURES, on } from '@/data/features';
import { useStore } from '@/data/store';
import { space } from '@/theme';

/** The yard owner chooses which parts of the app their yard uses. Owners and staff only see what's switched on. */
function Features() {
  const { db, mutate } = useStore();
  return (
    <>
      <Stack.Screen options={{ title: 'Features' }} />
      <Screen>
        <Small style={{ marginBottom: space.lg }}>
          Choose what {db.yard.name} uses. Anything switched off disappears for you, your staff and your liveries. Nothing is
          deleted: switch it back on and everything is where you left it.
        </Small>
        <Card>
          {FEATURES.map((f) => (
            <Toggle
              key={f.key}
              label={f.title}
              hint={f.about}
              value={on(db, f.key)}
              onChange={(v) =>
                mutate((d) => {
                  d.yard.features = { ...d.yard.features, [f.key]: v };
                })
              }
            />
          ))}
        </Card>
      </Screen>
    </>
  );
}

export default only(['yard'], Features);
