import { router } from 'expo-router';

import { BalanceCard, BrandHeader, HorseCard, Noticeboard, UpcomingList, agendaFor, greeting } from '@/components/shared';
import { Button, Row, Screen, Section, Spacer } from '@/components/ui';
import { useMe, useStore } from '@/data/store';
import { balance } from '@/data/util';
import { space } from '@/theme';

export default function OwnerHome() {
  const { db } = useStore();
  const me = useMe();
  const horses = db.horses.filter((h) => h.ownerId === me.id);
  const items = agendaFor(db, { horseIds: horses.map((h) => h.id), ownerId: me.id });

  return (
    <Screen edges={['top']}>
      <BrandHeader
        greeting={greeting(me.name)}
        subtitle={`${db.yard.name} · ${horses.length} ${horses.length === 1 ? 'horse' : 'horses'}`}
        onAvatar={() => router.push('/profile')}
      />

      <Row style={{ flexWrap: 'wrap', marginBottom: space.xl }}>
        <Button small icon="user-check" label="Book a lesson" onPress={() => router.push('/lessons')} />
        <Button small variant="secondary" icon="clock" label="Book arena" onPress={() => router.push('/booking')} />
        <Button
          small
          variant="secondary"
          icon="message-circle"
          label="Message yard"
          onPress={() => router.push(`/thread/${me.id}`)}
        />
        <Button small variant="secondary" icon="plus" label="Request a service" onPress={() => router.push('/service-request')} />
      </Row>

      <Section title="Your horses" action={{ label: 'Add a horse', onPress: () => router.push('/horse/edit') }}>
        {horses.map((h) => (
          <HorseCard key={h.id} horse={h} db={db} />
        ))}
      </Section>

      <Section title="This week" action={{ label: 'Open diary', onPress: () => router.push('/owner/diary') }}>
        <UpcomingList items={items} />
      </Section>

      <Section title="From the yard">
        <Noticeboard db={db} limit={3} />
      </Section>

      <Section title="Your account">
        <BalanceCard amount={balance(db, me.id)} label={`With ${db.yard.name}`} onPress={() => router.push('/owner/account')} />
      </Section>
      <Spacer />
    </Screen>
  );
}
