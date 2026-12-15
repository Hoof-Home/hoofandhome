import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { BrandHeader, HorseCard, NoticeTicker, Stat, UpcomingList, agendaFor, greeting } from '@/components/shared';
import { Button, Card, ListItem, Pill, Row, Screen, Section, Small, confirm } from '@/components/ui';
import { notifyRequestOutcome, overdueVaccinations } from '@/data/notify';
import { useMe, useStore } from '@/data/store';
import type { CareRequest } from '@/data/types';
import { addDays, balance, careLabel, formatDate, money, relativeDay, today } from '@/data/util';
import { colors, fonts, space } from '@/theme';
import { on } from '@/data/features';

/** Today, for the yard owner and for yard staff. Staff don't see money or vaccinations. */
export default function YardToday() {
  const { db, mutate } = useStore();
  const me = useMe();
  const staff = me.role === 'staff';
  const t = today();
  const owners = db.users.filter((u) => u.role === 'owner');
  const vetCare = db.horses.filter((h) => h.underVetCare);
  const outstanding = owners.reduce((s, o) => s + Math.max(0, balance(db, o.id)), 0);
  const services = on(db, 'services') ? db.serviceRequests.filter((r) => r.status === 'Requested') : [];
  const vacc = !staff && on(db, 'vaccineReminders');
  const overdue = vacc ? overdueVaccinations(db, t) : [];
  // Owners' keep-in / haynet asks for today and tomorrow, and any earlier ones nobody has answered.
  const asks = (on(db, 'requests') ? db.careRequests : [])
    .filter((r) => r.status === 'Sent' && r.date <= addDays(t, 1))
    .sort((a, b) => (a.date + a.at < b.date + b.at ? -1 : 1));
  const dueSoon = !vacc
    ? []
    : db.horses.flatMap((h) =>
        h.vaccinations.filter((v) => v.nextDue && v.nextDue >= t && v.nextDue <= addDays(t, 30)).map((v) => ({ horse: h, v })),
      );
  const items = agendaFor(db, { yardView: staff ? 'staff' : 'yard' });
  const unread = db.notifications.filter((n) => n.userId === me.id && !n.read).length;
  const attention = asks.length + overdue.length + services.length;

  const answer = (r: CareRequest, status: 'Done' | 'Not done') =>
    mutate((d) => {
      const x = d.careRequests.find((y) => y.id === r.id);
      if (!x) return;
      x.status = status;
      x.handledBy = me.id;
      x.handledAt = new Date().toISOString();
      notifyRequestOutcome(d, x);
    });

  return (
    <Screen edges={['top']}>
      <BrandHeader
        greeting={greeting(me.name)}
        subtitle={`${db.yard.name} · ${formatDate(t)}`}
        onAvatar={() => router.push('/profile')}
        bell={{ count: unread, onPress: () => router.push('/notifications') }}
      />

      {on(db, 'noticeboard') && <NoticeTicker db={db} />}

      <Row style={{ marginBottom: space.xl }} gap={space.sm}>
        <Stat value={db.horses.length} label="Horses" onPress={() => router.push('/yard/yard')} />
        <Stat value={vetCare.length} label="Vet care" alert={vetCare.length > 0} />
        {staff || !on(db, 'billing') ? (
          <Stat value={attention} label="To do" alert={attention > 0} />
        ) : (
          <Stat value={money(outstanding).replace('.00', '')} label="Owed" onPress={() => router.push('/yard/billing')} />
        )}
      </Row>

      <Row style={{ flexWrap: 'wrap', marginBottom: space.xl }}>
        {!staff && on(db, 'messages') && (
          <Button small icon="radio" label="Message all" onPress={() => router.push('/broadcast')} />
        )}
        {on(db, 'noticeboard') && (
          <Button small variant="secondary" icon="clipboard" label="Post update" onPress={() => router.push('/notice')} />
        )}
        {!staff && (
          <>
            {on(db, 'lessons') && (
              <Button small variant="secondary" icon="user-check" label="Lessons" onPress={() => router.push('/lessons')} />
            )}
            {on(db, 'events') && (
              <Button small variant="secondary" icon="calendar" label="Add event" onPress={() => router.push('/event/edit')} />
            )}
            {on(db, 'billing') && (
              <Button
                small
                variant="secondary"
                icon="file-plus"
                label="New invoice"
                onPress={() => router.push('/invoice/new')}
              />
            )}
            <Button small variant="secondary" icon="bar-chart-2" label="Reports" onPress={() => router.push('/reports')} />
            <Button small variant="secondary" icon="tag" label="Pricing" onPress={() => router.push('/pricing')} />
            <Button small variant="secondary" icon="sliders" label="Features" onPress={() => router.push('/features')} />
          </>
        )}
      </Row>

      {attention > 0 && (
        <Section title="Needs attention">
          {asks.map((r) => {
            const h = db.horses.find((x) => x.id === r.horseId);
            const o = db.users.find((u) => u.id === r.ownerId);
            const first = o?.name.split(' ')[0] ?? 'the owner';
            return (
              <Card key={r.id} style={{ marginBottom: space.sm }}>
                <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: fonts.sansBold, fontSize: 15, color: colors.ink }}>
                      {h?.name} · {relativeDay(r.date)}
                    </Text>
                    <Text style={{ fontFamily: fonts.sans, fontSize: 14, color: colors.ink, marginTop: 2 }}>{careLabel(r)}</Text>
                    <Small>From {o?.name ?? 'owner'}</Small>
                  </View>
                  <Pill tone="saddle" label="Owner request" />
                </Row>
                <Row style={{ marginTop: space.md }}>
                  <Button small icon="check" label="Done" onPress={() => answer(r, 'Done')} />
                  <Button
                    small
                    variant="secondary"
                    icon="x"
                    label="Not done"
                    onPress={() => confirm(`Let ${first} know this wasn't done?`, () => answer(r, 'Not done'), 'Not done')}
                  />
                </Row>
              </Card>
            );
          })}

          {overdue.length + services.length > 0 && (
            <Card style={{ paddingVertical: 0 }}>
              {overdue.map(({ horse, v, days }, i) => {
                const owner = db.users.find((u) => u.id === horse.ownerId);
                return (
                  <ListItem
                    key={`${horse.id}-${v.id}`}
                    last={i === overdue.length - 1 && !services.length}
                    title={`${horse.name} · ${v.type}`}
                    subtitle={`Overdue ${-days} day${days === -1 ? '' : 's'} (due ${formatDate(v.nextDue!)}) · ${
                      owner?.name.split(' ')[0] ?? 'Owner'
                    } reminded daily`}
                    right={<Pill tone="rose" label="Overdue" />}
                    onPress={() => router.push(`/horse/${horse.id}`)}
                  />
                );
              })}
              {services.map((r, i) => {
                const s = db.services.find((x) => x.id === r.serviceId);
                const h = db.horses.find((x) => x.id === r.horseId);
                return (
                  <ListItem
                    key={r.id}
                    last={i === services.length - 1}
                    title={`${s?.name} · ${h?.name}`}
                    subtitle={`Requested for ${formatDate(r.date)}${r.notes ? ` — ${r.notes}` : ''}`}
                    right={<Pill tone="saddle" label="Service" />}
                    onPress={() => router.push(staff || !on(db, 'billing') ? `/horse/${r.horseId}` : '/yard/billing')}
                  />
                );
              })}
            </Card>
          )}
        </Section>
      )}

      {vetCare.length > 0 && (
        <Section title="Under vet care">
          {vetCare.map((h) => (
            <View key={h.id}>
              <HorseCard horse={h} db={db} showOwner />
            </View>
          ))}
        </Section>
      )}

      {dueSoon.length > 0 && (
        <Section title="Vaccinations due soon">
          <Card style={{ paddingVertical: 0 }}>
            {dueSoon.map(({ horse, v }, i) => (
              <ListItem
                key={`${horse.id}-${v.id}`}
                last={i === dueSoon.length - 1}
                title={`${horse.name} · ${v.type}`}
                subtitle={`Booster due ${formatDate(v.nextDue!, { year: true })} · owner reminded`}
                right={<Pill tone="saddle" label="Due soon" />}
                onPress={() => router.push(`/horse/${horse.id}`)}
              />
            ))}
          </Card>
        </Section>
      )}

      <Section title="Coming up" action={{ label: 'Open diary', onPress: () => router.push('/yard/diary') }}>
        <UpcomingList items={items} days={7} />
      </Section>
    </Screen>
  );
}
