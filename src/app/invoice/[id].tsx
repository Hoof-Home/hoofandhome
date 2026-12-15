import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Text, View } from 'react-native';

import {
  Body,
  Button,
  Card,
  Chips,
  Empty,
  Eyebrow,
  Field,
  Pill,
  Row,
  Screen,
  Section,
  Small,
  Spacer,
  Title,
  confirm,
} from '@/components/ui';
import { useMe, useStore } from '@/data/store';
import { goBack } from '@/data/nav';
import { formatDate, invoiceOutstanding, invoicePaid, invoiceTotal, money, today, uid } from '@/data/util';
import { colors, fonts, space } from '@/theme';
import { only } from '@/components/guards';

const METHODS = ['Bank transfer', 'Card', 'Cash', 'Standing order'] as const;

function InvoiceDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, mutate } = useStore();
  const me = useMe();
  const inv = db.invoices.find((i) => i.id === id);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<string>('Bank transfer');

  if (!inv)
    return (
      <Screen>
        <Empty text="Invoice not found." />
      </Screen>
    );
  const owner = db.users.find((u) => u.id === inv.ownerId);
  const total = invoiceTotal(inv);
  const paid = invoicePaid(db, inv);
  const outstanding = invoiceOutstanding(db, inv);
  const isYard = me.role === 'yard';
  const payments = db.payments.filter((p) => p.invoiceId === inv.id);

  const recordPayment = () => {
    const amt = Number(amount || outstanding);
    if (!amt) return;
    mutate((d) => {
      d.payments.push({
        id: uid('pay'),
        ownerId: inv.ownerId,
        amount: Math.round(amt * 100) / 100,
        date: today(),
        method,
        invoiceId: inv.id,
      });
    });
    setAmount('');
  };

  return (
    <>
      <Stack.Screen options={{ title: `Invoice ${inv.number}` }} />
      <Screen>
        <Card>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View>
              <Eyebrow>{db.yard.name}</Eyebrow>
              <Small>{db.yard.address}</Small>
            </View>
            {inv.status === 'Draft' ? (
              <Pill label="Draft" />
            ) : outstanding > 0.005 ? (
              <Pill tone={inv.due < today() ? 'rose' : 'saddle'} label={inv.due < today() ? 'Overdue' : 'Unpaid'} />
            ) : (
              <Pill tone="moss" label="Paid" />
            )}
          </Row>
          <Spacer h={space.lg} />
          <Title>{money(total)}</Title>
          <Small>
            To {owner?.name} · issued {formatDate(inv.issued, { year: true })} · due {formatDate(inv.due, { year: true })}
          </Small>
          <Spacer h={space.lg} />
          {inv.lines.map((l) => (
            <Row key={l.id} style={{ paddingVertical: 8, borderTopWidth: 0.5, borderTopColor: colors.stone }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.sansMedium, fontSize: 14, color: colors.ink }}>{l.description}</Text>
                {l.qty !== 1 && (
                  <Small>
                    {l.qty} × {money(l.unitPrice)}
                  </Small>
                )}
              </View>
              <Text style={{ fontFamily: fonts.sansMedium, fontSize: 14, color: colors.ink }}>{money(l.qty * l.unitPrice)}</Text>
            </Row>
          ))}
          <Row style={{ justifyContent: 'space-between', paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.ink }}>
            <Text style={{ fontFamily: fonts.sansBold, fontSize: 14, color: colors.ink }}>Total</Text>
            <Text style={{ fontFamily: fonts.sansBold, fontSize: 14, color: colors.ink }}>{money(total)}</Text>
          </Row>
          {paid > 0 && (
            <>
              <Row style={{ justifyContent: 'space-between', paddingTop: 6 }}>
                <Small>Paid</Small>
                <Small>− {money(paid)}</Small>
              </Row>
              <Row style={{ justifyContent: 'space-between', paddingTop: 6 }}>
                <Text style={{ fontFamily: fonts.sansBold, fontSize: 14, color: colors.saddle }}>Left to pay</Text>
                <Text style={{ fontFamily: fonts.sansBold, fontSize: 14, color: colors.saddle }}>{money(outstanding)}</Text>
              </Row>
            </>
          )}
          {!!inv.note && (
            <>
              <Spacer h={space.md} />
              <Body muted>{inv.note}</Body>
            </>
          )}
        </Card>
        <Spacer h={space.xl} />

        {payments.length > 0 && (
          <Section title="Payments">
            {payments.map((p) => (
              <Row key={p.id} style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                <Small>
                  {formatDate(p.date, { year: true })} · {p.method}
                </Small>
                <Text style={{ fontFamily: fonts.sansMedium, fontSize: 14, color: colors.forestSoft }}>{money(p.amount)}</Text>
              </Row>
            ))}
          </Section>
        )}

        {isYard && inv.status === 'Draft' && (
          <>
            <Button
              icon="send"
              label="Send to owner"
              onPress={() =>
                mutate((d) => {
                  const x = d.invoices.find((y) => y.id === inv.id);
                  if (x) {
                    x.status = 'Sent';
                    x.issued = today();
                  }
                })
              }
            />
            <Spacer h={space.md} />
            <Button
              variant="danger"
              label="Delete draft"
              onPress={() =>
                confirm('Delete this draft invoice?', () => {
                  mutate((d) => {
                    d.invoices = d.invoices.filter((x) => x.id !== inv.id);
                  });
                  goBack();
                })
              }
            />
          </>
        )}

        {isYard && inv.status === 'Sent' && outstanding > 0.005 && (
          <Section title="Record a payment">
            <Chips options={METHODS} value={METHODS.find((m) => m === method)} onChange={setMethod} />
            <Field
              label="Amount (£)"
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={(v) => setAmount(v.replace(/[^\d.]/g, ''))}
              placeholder={outstanding.toFixed(2)}
              hint="Leave blank to record the full amount."
            />
            <Button icon="check" label="Record payment" onPress={recordPayment} />
          </Section>
        )}

        {!isYard && outstanding > 0.005 && (
          <Card tone="moss">
            <Body>
              Pay by bank transfer using reference <Text style={{ fontFamily: fonts.sansBold }}>{inv.number}</Text>. Your balance
              updates once the yard records the payment.
            </Body>
          </Card>
        )}
      </Screen>
    </>
  );
}

export default only(['yard', 'owner'], InvoiceDetail, 'billing');
