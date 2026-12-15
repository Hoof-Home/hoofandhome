import { Stack, router, useLocalSearchParams } from 'expo-router';

import { BalanceCard, HorseCard, LedgerList } from '@/components/shared';
import { Button, Card, Empty, KeyValue, Row, Screen, Section, Spacer } from '@/components/ui';
import { useStore } from '@/data/store';
import { balance, emergencyLabel } from '@/data/util';
import { space } from '@/theme';
import { only } from '@/components/guards';
import { on } from '@/data/features';

/** The yard owner's view of one livery client. */
function Client() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db } = useStore();
  const owner = db.users.find((u) => u.id === id);
  if (!owner)
    return (
      <Screen>
        <Empty text="Client not found." />
      </Screen>
    );
  const horses = db.horses.filter((h) => h.ownerId === owner.id);

  return (
    <>
      <Stack.Screen options={{ title: owner.name }} />
      <Screen>
        <Row style={{ marginBottom: space.xl }}>
          {on(db, 'messages') && (
            <Button small icon="message-circle" label="Message" onPress={() => router.push(`/thread/${owner.id}`)} />
          )}
          {on(db, 'billing') && (
            <Button
              small
              variant="secondary"
              icon="file-plus"
              label="Invoice"
              onPress={() => router.push(`/invoice/new?ownerId=${owner.id}`)}
            />
          )}
        </Row>
        <Section title="Contact">
          <Card style={{ paddingVertical: 4 }}>
            <KeyValue label="Mobile" value={owner.phone} />
            <KeyValue label="Email" value={owner.email} />
            <KeyValue label="Emergency" value={emergencyLabel(owner.emergency, owner.emergencyContact)} last />
          </Card>
        </Section>
        <Section title="Horses">
          {horses.length ? horses.map((h) => <HorseCard key={h.id} horse={h} db={db} />) : <Empty text="No horses yet." />}
        </Section>
        {on(db, 'billing') && (
          <Section title="Account">
            <BalanceCard amount={balance(db, owner.id)} label="Running tally" />
            <Spacer h={space.md} />
            <LedgerList db={db} ownerId={owner.id} />
          </Section>
        )}
      </Screen>
    </>
  );
}

export default only(['yard'], Client);
