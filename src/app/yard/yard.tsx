import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  Button,
  Card,
  Chip,
  Field,
  HorseAvatar,
  Icon,
  ListItem,
  PersonAvatar,
  Pill,
  Row,
  Screen,
  Section,
  Small,
  Toggle,
} from '@/components/ui';
import { useStore } from '@/data/store';
import { balance, money, uid } from '@/data/util';
import { colors, fonts, radius, space } from '@/theme';

type View_ = 'Stables' | 'Turnout' | 'Liveries';

/** The yard owner's view of the yard: who is in which stable, turnout fields, and livery clients. */
export default function YardScreen() {
  const [tab, setTab] = useState<View_>('Stables');
  return (
    <Screen>
      <Row style={{ marginBottom: space.lg }}>
        {(['Stables', 'Turnout', 'Liveries'] as const).map((t) => (
          <Chip key={t} label={t} active={tab === t} onPress={() => setTab(t)} />
        ))}
      </Row>
      {tab === 'Stables' && <Stables />}
      {tab === 'Turnout' && <Turnout />}
      {tab === 'Liveries' && <Liveries />}
    </Screen>
  );
}

function Stables() {
  const { db, mutate } = useStore();
  const [name, setName] = useState('');
  const blocks = Array.from(new Set(db.stables.map((s) => s.block)));
  const empty = db.stables.filter((s) => !db.horses.some((h) => h.stableId === s.id)).length;
  const unstabled = db.horses.filter((h) => !h.stableId);
  return (
    <>
      <Small style={{ marginBottom: space.md }}>
        {db.stables.length} stables · {empty} empty. Tap a horse to open their profile; assign stables from the horse's edit
        screen.
      </Small>
      {blocks.map((b) => (
        <Section key={b} title={b}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {db.stables
              .filter((s) => s.block === b)
              .map((s) => {
                const h = db.horses.find((x) => x.stableId === s.id);
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => h && router.push(`/horse/${h.id}`)}
                    style={{
                      width: '48%',
                      minHeight: 92,
                      padding: space.md,
                      borderRadius: radius.md,
                      borderWidth: h ? 0.5 : 1,
                      borderStyle: h ? 'solid' : 'dashed',
                      borderColor: h?.underVetCare ? colors.rose : colors.stone,
                      backgroundColor: h ? (h.underVetCare ? colors.roseSoft : colors.paper) : 'transparent',
                    }}
                  >
                    <Text style={{ fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1.6, color: colors.saddle }}>
                      {s.name.toUpperCase()}
                    </Text>
                    {h ? (
                      <Row style={{ marginTop: space.sm }}>
                        <HorseAvatar name={h.name} colour={h.colour} photo={h.photo} size={34} />
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink }}>{h.name}</Text>
                          <Small>
                            {h.livery}
                            {h.underVetCare ? ' · vet care' : ''}
                          </Small>
                        </View>
                      </Row>
                    ) : (
                      <Small style={{ marginTop: space.sm }}>Empty</Small>
                    )}
                  </Pressable>
                );
              })}
          </View>
        </Section>
      ))}
      {unstabled.length > 0 && (
        <Section title="Not stabled">
          <Card style={{ paddingVertical: 0 }}>
            {unstabled.map((h, i) => (
              <ListItem
                key={h.id}
                last={i === unstabled.length - 1}
                title={h.name}
                subtitle={`${h.livery} livery · tap to assign a stable`}
                left={<HorseAvatar name={h.name} colour={h.colour} size={34} />}
                onPress={() => router.push(`/horse/edit?id=${h.id}`)}
              />
            ))}
          </Card>
        </Section>
      )}
      <Section title="Add a stable">
        <Row>
          <View style={{ flex: 1 }}>
            <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Stable 6" />
          </View>
          <Button
            small
            label="Add"
            icon="plus"
            disabled={!name.trim()}
            onPress={() => {
              mutate((d) => {
                d.stables.push({ id: uid('s'), name: name.trim(), block: blocks[0] ?? 'Main yard' });
              });
              setName('');
            }}
          />
        </Row>
      </Section>
    </>
  );
}

function Turnout() {
  const { db, mutate } = useStore();
  const [name, setName] = useState('');
  return (
    <>
      {db.paddocks.map((p) => {
        const horses = db.horses.filter((h) => h.paddockId === p.id);
        return (
          <Card key={p.id} style={{ marginBottom: space.md }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Row>
                <Icon name="sun" color={colors.saddle} />
                <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.ink }}>{p.name}</Text>
              </Row>
              {p.resting ? <Pill tone="saddle" label="Resting" /> : <Pill tone="moss" label={`${horses.length} out`} />}
            </Row>
            {!!p.notes && <Small style={{ marginTop: 4 }}>{p.notes}</Small>}
            <Row style={{ flexWrap: 'wrap', marginTop: space.md }} gap={6}>
              {horses.map((h) => (
                <Pressable key={h.id} onPress={() => router.push(`/horse/${h.id}`)}>
                  <Pill label={h.name} />
                </Pressable>
              ))}
              {!horses.length && <Small>No horses assigned.</Small>}
            </Row>
            <View style={{ marginTop: space.md }}>
              <Toggle
                label="Resting"
                value={p.resting}
                onChange={(v) =>
                  mutate((d) => {
                    const x = d.paddocks.find((y) => y.id === p.id);
                    if (x) x.resting = v;
                  })
                }
              />
            </View>
          </Card>
        );
      })}
      <Section title="Turnout routines">
        <Card style={{ paddingVertical: 0 }}>
          {db.horses.map((h, i) => (
            <ListItem
              key={h.id}
              last={i === db.horses.length - 1}
              title={h.name}
              subtitle={h.turnout || 'No routine set'}
              onPress={() => router.push(`/horse/edit?id=${h.id}`)}
            />
          ))}
        </Card>
      </Section>
      <Section title="Add a field">
        <Row>
          <View style={{ flex: 1 }}>
            <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Bottom paddock" />
          </View>
          <Button
            small
            label="Add"
            icon="plus"
            disabled={!name.trim()}
            onPress={() => {
              mutate((d) => {
                d.paddocks.push({ id: uid('p'), name: name.trim(), notes: '', resting: false });
              });
              setName('');
            }}
          />
        </Row>
      </Section>
    </>
  );
}

function Liveries() {
  const { db, me } = useStore();
  // Staff see who owns which horse, but not accounts.
  const staff = me?.role === 'staff';
  const owners = db.users.filter((u) => u.role === 'owner');
  return (
    <>
      {owners.map((o) => {
        const horses = db.horses.filter((h) => h.ownerId === o.id);
        const bal = balance(db, o.id);
        return (
          <Card key={o.id} onPress={staff ? undefined : () => router.push(`/client/${o.id}`)} style={{ marginBottom: space.md }}>
            <Row gap={space.md}>
              <PersonAvatar name={o.name} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.sansBold, fontSize: 15, color: colors.ink }}>{o.name}</Text>
                <Small>{horses.map((h) => h.name).join(', ') || 'No horses'}</Small>
              </View>
              {staff ? (
                <Small>{o.phone}</Small>
              ) : bal > 0.005 ? (
                <Pill tone="saddle" label={`${money(bal)} due`} />
              ) : (
                <Pill tone="moss" label="Settled" />
              )}
            </Row>
          </Card>
        );
      })}
      <Small style={{ textAlign: 'center' }}>Inviting new liveries arrives once the app is connected to a server.</Small>
    </>
  );
}
