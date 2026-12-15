import { Stack, router, useLocalSearchParams } from 'expo-router';

import { BalanceCard, HorseCard, LedgerList } from '@/components/shared';
import { Button, Card, Empty, KeyValue, Row, Screen, Section, Spacer } from '@/components/ui';
import { useStore } from '@/data/store';
import { balance } from '@/data/util';
import { space } from '@/theme';
import { only } from '@/components/guards';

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
          <Button small icon="message-circle" label="Message" onPress={() => router.push(`/thread/${owner.id}`)} />
          <Button
            small
            variant="secondary"
            icon="file-plus"
            label="Invoice"
            onPress={() => router.push(`/invoice/new?ownerId=${owner.id}`)}
          />
        </Row>
        <Section title="Contact">
          <Card style={{ paddingVertical: 4 }}>
            <KeyValue label="Mobile" value={owner.phone} />
            <KeyValue label="Email" value={owner.email} />
            <KeyValue label="Emergency" value={owner.emergencyContact} last />
          </Card>
        </Section>
        <Section title="Horses">
          {horses.length ? horses.map((h) => <HorseCard key={h.id} horse={h} db={db} />) : <Empty text="No horses yet." />}
        </Section>
        <Section title="Account">
          <BalanceCard amount={balance(db, owner.id)} label="Running tally" />
          <Spacer h={space.md} />
          <LedgerList db={db} ownerId={owner.id} />
        </Section>
      </Screen>
    </>
  );
}

export default only(['yard'], Client);
