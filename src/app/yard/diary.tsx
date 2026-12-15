import { router } from 'expo-router';

import { Diary, agendaFor } from '@/components/shared';
import { Button, Screen } from '@/components/ui';
import { useStore } from '@/data/store';

export default function YardDiary() {
  const { db } = useStore();
  return (
    <Screen>
      <Diary
        items={agendaFor(db, {})}
        actions={
          <>
            <Button small icon="plus" label="Add event" onPress={() => router.push('/event/edit')} />
            <Button small variant="secondary" icon="user-check" label="Lessons" onPress={() => router.push('/lessons')} />
            <Button small variant="secondary" icon="clock" label="Arenas" onPress={() => router.push('/booking')} />
            <Button
              small
              variant="secondary"
              icon="tool"
              label="Add a visit"
              onPress={() => router.push('/horse/record?type=visit')}
            />
          </>
        }
      />
    </Screen>
  );
}
