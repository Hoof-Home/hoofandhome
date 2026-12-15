import { Stack, router, useLocalSearchParams } from 'expo-router';

import { ThreadView } from '@/components/ThreadView';
import { IconButton } from '@/components/ui';
import { useMe, useStore } from '@/data/store';

/** A conversation, keyed by the horse owner's id. */
export default function ThreadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db } = useStore();
  const me = useMe();
  const owner = db.users.find((u) => u.id === id);
  const title = me.role === 'yard' ? (owner?.name ?? 'Message') : 'Yard team';
  return (
    <>
      <Stack.Screen
        options={{
          title,
          headerRight:
            me.role === 'yard' && owner
              ? () => <IconButton name="user" onPress={() => router.push(`/client/${owner.id}`)} />
              : undefined,
        }}
      />
      <ThreadView ownerId={id} />
    </>
  );
}
