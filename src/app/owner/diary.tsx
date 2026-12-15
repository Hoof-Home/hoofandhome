import { router } from 'expo-router';

import { Diary, agendaFor } from '@/components/shared';
import { Button, Screen } from '@/components/ui';
import { useMe, useStore } from '@/data/store';

export default function OwnerDiary() {
  const { db } = useStore();
  const me = useMe();
  const horseIds = db.horses.filter((h) => h.ownerId === me.id).map((h) => h.id);
  // Owners see yard events, their own horses' visits, and every arena booking (so they can see when it's busy).
  const items = agendaFor(db, { horseIds });
  return (
    <Screen>
      <Diary
        items={items}
        actions={
          <>
            <Button small icon="user-check" label="Book a lesson" onPress={() => router.push('/lessons')} />
            <Button small variant="secondary" icon="clock" label="Book arena" onPress={() => router.push('/booking')} />
            <Button
              small
              variant="secondary"
              icon="plus"
              label="Add a visit"
              onPress={() => router.push('/horse/record?type=visit')}
            />
          </>
        }
      />
    </Screen>
  );
}
