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
  Select,
} from '@/components/ui';
import { useStore } from '@/data/store';
import { balance, barnsOf, money, turnoutLabel, uid } from '@/data/util';
import { colors, fonts, radius, space } from '@/theme';
import { on } from '@/data/features';
import { MoveHorse } from '@/components/MoveHorse';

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
  const { db, me, mutate } = useStore();
  // Only the yard owner moves horses; staff can look.
  const canMove = me?.role === 'yard';
  const [moving, setMoving] = useState<string | undefined>();
  const blocks = barnsOf(db);
  const [name, setName] = useState('');
  const [newBarn, setNewBarn] = useState<string | undefined>(blocks[0]);
  const empty = db.stables.filter((s) => !db.horses.some((h) => h.stableId === s.id)).length;
  const unstabled = db.horses.filter((h) => !h.stableId && !h.barn);
  return (
    <>
      <Small style={{ marginBottom: space.md }}>
        {blocks.length} barns · {db.stables.length} stables · {empty} empty. Tap a horse to open their profile, or the arrows to
        move it; choose a horse's barn and stable from its edit screen. Add or remove barns in Yard settings.
      </Small>
      {blocks.map((b) => {
        const loose = db.horses.filter((h) => !h.stableId && h.barn === b);
        return (
          <Section key={b} title={b}>
            {!db.stables.some((s) => s.block === b) && !loose.length && <Small>No stables or horses in this barn yet.</Small>}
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
                      <Row style={{ justifyContent: 'space-between' }}>
                        <Text style={{ fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1.6, color: colors.saddle }}>
                          {s.name.toUpperCase()}
                        </Text>
                        {h && canMove && (
                          <Pressable onPress={() => setMoving(h.id)} hitSlop={10} accessibilityLabel={`Move ${h.name}`}>
                            <Icon name="move" size={14} color={colors.forestSoft} />
                          </Pressable>
                        )}
                      </Row>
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
            {loose.length > 0 && (
              <Card style={{ paddingVertical: 0, marginTop: space.sm }}>
                {loose.map((h, i) => (
                  <ListItem
                    key={h.id}
                    last={i === loose.length - 1}
                    title={h.name}
                    subtitle={`In ${b} · no stable yet${canMove ? ' · tap to move' : ''}`}
                    left={<HorseAvatar name={h.name} colour={h.colour} photo={h.photo} size={34} />}
                    onPress={() => (canMove ? setMoving(h.id) : router.push(`/horse/${h.id}`))}
                  />
                ))}
              </Card>
            )}
          </Section>
        );
      })}
      {unstabled.length > 0 && (
        <Section title="No barn yet">
          <Card style={{ paddingVertical: 0 }}>
            {unstabled.map((h, i) => (
              <ListItem
                key={h.id}
                last={i === unstabled.length - 1}
                title={h.name}
                subtitle={`${h.livery} livery${canMove ? ' · tap to choose a barn and stable' : ''}`}
                left={<HorseAvatar name={h.name} colour={h.colour} size={34} />}
                onPress={() => (canMove ? setMoving(h.id) : router.push(`/horse/${h.id}`))}
              />
            ))}
          </Card>
        </Section>
      )}
      <MoveHorse horseId={moving} onClose={() => setMoving(undefined)} />
      <Section title="Add a stable">
        {blocks.length > 0 && <Select label="Barn" options={blocks} value={newBarn} onChange={setNewBarn} />}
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
                d.stables.push({ id: uid('s'), name: name.trim(), block: newBarn ?? blocks[0] ?? 'Main yard' });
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
              subtitle={turnoutLabel(h) || 'No routine set'}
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
              {staff || !on(db, 'billing') ? (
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
