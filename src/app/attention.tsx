import { Stack } from 'expo-router';
import React from 'react';

import { AttentionList } from '@/components/attention';
import { only } from '@/components/guards';
import { Screen } from '@/components/ui';

/** Needs attention, in full: opened from the count on Today. */
function Attention() {
  return (
    <>
      <Stack.Screen options={{ title: 'Needs attention' }} />
      <Screen>
        <AttentionList />
      </Screen>
    </>
  );
}

export default only(['yard', 'staff'], Attention);
