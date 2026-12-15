import { router } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';

import { Button, Card, Empty, ListItem, Pill, Row, Small, confirm } from '@/components/ui';
import { on } from '@/data/features';
import { notifyRequestOutcome, overdueVaccinations } from '@/data/notify';
import { useMe, useStore } from '@/data/store';
import type { CareRequest, DB, Role } from '@/data/types';
import { addDays, careLabel, formatDate, horseWhere, invoiceOutstanding, money, relativeDay, today } from '@/data/util';
import { colors, fonts, space } from '@/theme';

/** Everything waiting on the yard: owner requests, overdue vaccinations, service requests and payments to confirm. */
export function attentionFor(db: DB, role: Role) {
  const t = today();
  const staff = role === 'staff';
  const asks = (on(db, 'requests') ? db.careRequests : [])
    .filter((r) => r.status === 'Sent' && r.date <= addDays(t, 1))
    .sort((a, b) => (a.date + a.at < b.date + b.at ? -1 : 1));
  const overdue = !staff && on(db, 'vaccineReminders') ? overdueVaccinations(db, t) : [];
  const services = on(db, 'services') ? db.serviceRequests.filter((r) => r.status === 'Requested') : [];
  const payments = !staff && on(db, 'billing') ? db.invoices.filter((i) => i.paidClaim && invoiceOutstanding(db, i) > 0.005) : [];
  return { asks, overdue, services, payments, count: asks.length + overdue.length + services.length + payments.length };
}

/** The full needs-attention list, with Done / Not done on owner requests. */
export function AttentionList() {
  const { db, mutate } = useStore();
  const me = useMe();
  const staff = me.role === 'staff';
  const { asks, overdue, services, payments, count } = attentionFor(db, me.role);

  const answer = (r: CareRequest, status: 'Done' | 'Not done') =>
    mutate((d) => {
      const x = d.careRequests.find((y) => y.id === r.id);
      if (!x) return;
      x.status = status;
      x.handledBy = me.id;
      x.handledAt = new Date().toISOString();
      notifyRequestOutcome(d, x);
    });

  if (!count) return <Empty icon="check-circle" text="Nothing needs attention. All clear." />;

  return (
    <>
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
                {!!horseWhere(db, r.horseId) && <Small>{horseWhere(db, r.horseId)}</Small>}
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

      {overdue.length + services.length + payments.length > 0 && (
        <Card style={{ paddingVertical: 0 }}>
          {payments.map((inv, i) => {
            const o = db.users.find((u) => u.id === inv.ownerId);
            return (
              <ListItem
                key={inv.id}
                last={i === payments.length - 1 && !overdue.length && !services.length}
                title={`${o?.name ?? 'Owner'} · ${inv.number}`}
                subtitle={`Says they paid ${money(invoiceOutstanding(db, inv))} by ${inv.paidClaim!.method.toLowerCase()} on ${formatDate(inv.paidClaim!.at)}`}
                right={<Pill tone="moss" label="Confirm payment" />}
                onPress={() => router.push(`/invoice/${inv.id}`)}
              />
            );
          })}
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
                subtitle={[horseWhere(db, r.horseId), `Requested for ${formatDate(r.date)}${r.notes ? ` — ${r.notes}` : ''}`]
                  .filter(Boolean)
                  .join(' · ')}
                right={<Pill tone="saddle" label="Service" />}
                onPress={() => router.push(staff || !on(db, 'billing') ? `/horse/${r.horseId}` : '/yard/billing')}
              />
            );
          })}
        </Card>
      )}
    </>
  );
}
