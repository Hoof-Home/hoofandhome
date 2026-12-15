import { router } from 'expo-router';
import { View } from 'react-native';

import { BrandHeader, HorseCard, Noticeboard, Stat, UpcomingList, agendaFor, greeting } from '@/components/shared';
import { Button, Card, ListItem, Pill, Row, Screen, Section } from '@/components/ui';
import { useMe, useStore } from '@/data/store';
import { addDays, balance, formatDate, money, today } from '@/data/util';
import { space } from '@/theme';

export default function YardToday() {
  const { db } = useStore();
  const me = useMe();
  const t = today();
  const owners = db.users.filter((u) => u.role === 'owner');
  const vetCare = db.horses.filter((h) => h.underVetCare);
  const outstanding = owners.reduce((s, o) => s + Math.max(0, balance(db, o.id)), 0);
  const requests = db.serviceRequests.filter((r) => r.status === 'Requested');
  const vaccsDue = db.horses.flatMap((h) =>
    h.vaccinations.filter((v) => v.nextDue && v.nextDue <= addDays(t, 30)).map((v) => ({ horse: h, v })),
  );
  const items = agendaFor(db, {});

  return (
    <Screen edges={['top']}>
      <BrandHeader
        greeting={greeting(me.name)}
        subtitle={`${db.yard.name} · ${formatDate(t)}`}
        onAvatar={() => router.push('/profile')}
      />

      <Row style={{ marginBottom: space.xl }} gap={space.sm}>
        <Stat value={db.horses.length} label="Horses" onPress={() => router.push('/yard/yard')} />
        <Stat value={vetCare.length} label="Vet care" alert={vetCare.length > 0} />
        <Stat value={money(outstanding).replace('.00', '')} label="Owed" onPress={() => router.push('/yard/billing')} />
      </Row>

      <Row style={{ flexWrap: 'wrap', marginBottom: space.xl }}>
        <Button small icon="radio" label="Message all" onPress={() => router.push('/broadcast')} />
        <Button small variant="secondary" icon="clipboard" label="Post update" onPress={() => router.push('/notice')} />
        <Button small variant="secondary" icon="user-check" label="Lessons" onPress={() => router.push('/lessons')} />
        <Button small variant="secondary" icon="calendar" label="Add event" onPress={() => router.push('/event/edit')} />
        <Button small variant="secondary" icon="file-plus" label="New invoice" onPress={() => router.push('/invoice/new')} />
      </Row>

      {vetCare.length > 0 && (
        <Section title="Under vet care">
          {vetCare.map((h) => (
            <View key={h.id}>
              <HorseCard horse={h} db={db} showOwner />
            </View>
          ))}
        </Section>
      )}

      {(requests.length > 0 || vaccsDue.length > 0) && (
        <Section title="Needs attention">
          <Card style={{ paddingVertical: 0 }}>
            {requests.map((r, i) => {
              const s = db.services.find((x) => x.id === r.serviceId);
              const h = db.horses.find((x) => x.id === r.horseId);
              return (
                <ListItem
                  key={r.id}
                  last={i === requests.length - 1 && !vaccsDue.length}
                  title={`${s?.name} · ${h?.name}`}
                  subtitle={`Requested for ${formatDate(r.date)}${r.notes ? ` — ${r.notes}` : ''}`}
                  right={<Pill tone="saddle" label="Request" />}
                  onPress={() => router.push('/yard/billing')}
                />
              );
            })}
            {vaccsDue.map(({ horse, v }, i) => (
              <ListItem
                key={`${horse.id}-${v.id}`}
                last={i === vaccsDue.length - 1}
                title={`${horse.name} · ${v.type}`}
                subtitle={`Booster ${v.nextDue! < t ? 'overdue since' : 'due'} ${formatDate(v.nextDue!, { year: true })}`}
                right={<Pill tone={v.nextDue! < t ? 'rose' : 'saddle'} label={v.nextDue! < t ? 'Overdue' : 'Due soon'} />}
                onPress={() => router.push(`/horse/${horse.id}`)}
              />
            ))}
          </Card>
        </Section>
      )}

      <Section title="Coming up" action={{ label: 'Open diary', onPress: () => router.push('/yard/diary') }}>
        <UpcomingList items={items} days={7} />
      </Section>

      <Section title="Noticeboard" action={{ label: 'Post update', onPress: () => router.push('/notice') }}>
        <Noticeboard db={db} limit={3} />
      </Section>
    </Screen>
  );
}
