import { router } from 'expo-router';

import { HorseCard } from '@/components/shared';
import { Button, Empty, Screen } from '@/components/ui';
import { useMe, useStore } from '@/data/store';

export default function MyHorses() {
  const { db } = useStore();
  const me = useMe();
  const horses = db.horses.filter((h) => h.ownerId === me.id);
  return (
    <Screen>
      {horses.length === 0 && <Empty icon="heart" text="Add your first horse to get started." />}
      {horses.map((h) => (
        <HorseCard key={h.id} horse={h} db={db} />
      ))}
      <Button icon="plus" label="Add a horse" onPress={() => router.push('/horse/edit')} />
    </Screen>
  );
}
