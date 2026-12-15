import { Stack, router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { only } from '@/components/guards';
import { LessonPrice, LiveryPrices, ServicePrices } from '@/components/PriceList';
import {
  Button,
  Card,
  Chips,
  Field,
  IconButton,
  ListItem,
  Pill,
  Row,
  Screen,
  Section,
  Small,
  Spacer,
  Toggle,
  confirm,
} from '@/components/ui';
import { on } from '@/data/features';
import { useStore } from '@/data/store';
import { barnsOf, horseBarn, uid } from '@/data/util';
import { colors, fonts, radius, space } from '@/theme';

export const SETTINGS_TABS = ['About', 'Livery Types', 'Barns', 'Turnout', 'Lessons', 'Services'] as const;
type Tab = (typeof SETTINGS_TABS)[number];

/** A row of tabs along the top of the settings page; scrolls sideways on narrow phones. */
function TabStrip({ tab, onTab, tabs }: { tab: Tab; onTab: (t: Tab) => void; tabs: readonly Tab[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: space.lg }}>
      <Row gap={6}>
        {tabs.map((t) => {
          const active = t === tab;
          return (
            <Pressable
              key={t}
              onPress={() => onTab(t)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={{
                paddingVertical: 9,
                paddingHorizontal: 14,
                borderRadius: radius.pill,
                backgroundColor: active ? colors.forest : colors.paper,
                borderWidth: 0.5,
                borderColor: active ? colors.forest : colors.stone,
              }}
            >
              <Text style={{ fontFamily: fonts.sansMedium, fontSize: 13, color: active ? colors.cream : colors.ink }}>{t}</Text>
            </Pressable>
          );
        })}
      </Row>
    </ScrollView>
  );
}

/** Name, address, description, arenas and opening hours. */
function About() {
  const { db, mutate } = useStore();
  const [yard, setYard] = useState({ ...db.yard, arenasText: db.yard.arenas.join(', ') });
  const [saved, setSaved] = useState(false);
  const edit = (patch: Partial<typeof yard>) => {
    setYard({ ...yard, ...patch });
    setSaved(false);
  };
  const save = () => {
    const arenas = yard.arenasText
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);
    mutate((d) => {
      d.yard = {
        ...d.yard, // keeps barns, features, prices and lesson settings
        name: yard.name,
        address: yard.address,
        about: yard.about,
        arenas,
        arenaOpenHour: Math.min(23, Number(yard.arenaOpenHour) || 7),
        arenaCloseHour: Math.min(24, Number(yard.arenaCloseHour) || 20),
        lessonArena: arenas.includes(d.yard.lessonArena) ? d.yard.lessonArena : (arenas[0] ?? ''),
      };
    });
    setSaved(true);
  };
  return (
    <>
      <Field label="Yard name" value={yard.name} onChangeText={(v) => edit({ name: v })} />
      <Field label="Address" value={yard.address} onChangeText={(v) => edit({ address: v })} />
      <Field label="About" multiline value={yard.about} onChangeText={(v) => edit({ about: v })} />
      <Field label="Arenas (comma separated)" value={yard.arenasText} onChangeText={(v) => edit({ arenasText: v })} />
      <Row>
        <View style={{ flex: 1 }}>
          <Field
            label="Arena opens (hour)"
            keyboardType="number-pad"
            value={String(yard.arenaOpenHour)}
            onChangeText={(v) => edit({ arenaOpenHour: Number(v.replace(/\D/g, '')) })}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Field
            label="Arena closes (hour)"
            keyboardType="number-pad"
            value={String(yard.arenaCloseHour)}
            onChangeText={(v) => edit({ arenaCloseHour: Number(v.replace(/\D/g, '')) })}
          />
        </View>
      </Row>
      <Button label={saved ? 'Saved' : 'Save yard details'} icon={saved ? 'check' : undefined} onPress={save} />
    </>
  );
}

/** Add and remove barns. */
function Barns() {
  const { db, mutate } = useStore();
  const [barnName, setBarnName] = useState('');
  const barns = barnsOf(db);
  return (
    <>
      <Section title="Barns">
        <Card style={{ paddingVertical: 0 }}>
          {barns.map((b, i) => {
            const stables = db.stables.filter((s) => s.block === b);
            const horses = db.horses.filter((h) => horseBarn(db, h) === b);
            return (
              <ListItem
                key={b}
                last={i === barns.length - 1}
                title={b}
                subtitle={`${stables.length} stable${stables.length === 1 ? '' : 's'} · ${horses.length} horse${horses.length === 1 ? '' : 's'}`}
                right={
                  <IconButton
                    name="trash-2"
                    color={colors.faint}
                    onPress={() =>
                      confirm(
                        stables.length || horses.length
                          ? `Remove ${b}? Its ${stables.length} stables go too, and its horses will need a new barn.`
                          : `Remove ${b}?`,
                        () =>
                          mutate((d) => {
                            const ids = d.stables.filter((s) => s.block === b).map((s) => s.id);
                            d.stables = d.stables.filter((s) => s.block !== b);
                            for (const h of d.horses) {
                              if (h.barn === b || (h.stableId && ids.includes(h.stableId))) {
                                h.barn = undefined;
                                h.stableId = undefined;
                              }
                            }
                            d.yard.barns = barnsOf(d).filter((x) => x !== b);
                          }),
                        'Remove barn',
                      )
                    }
                  />
                }
              />
            );
          })}
        </Card>
        <Spacer h={space.sm} />
        <Row>
          <View style={{ flex: 1 }}>
            <Field label="New barn" value={barnName} onChangeText={setBarnName} placeholder="e.g. Top Barn, Mews Stables" />
          </View>
          <Button
            small
            icon="plus"
            label="Add"
            disabled={!barnName.trim() || barns.includes(barnName.trim())}
            onPress={() => {
              mutate((d) => {
                d.yard.barns = [...barnsOf(d), barnName.trim()];
              });
              setBarnName('');
            }}
          />
        </Row>
        <Small>Choose each horse's barn from its edit screen. Add stables to a barn on the Yard tab.</Small>
      </Section>
    </>
  );
}

/** Turnout fields: add, describe, rest and remove them. Each horse's winter and summer routine is on its own page. */
function Turnout() {
  const { db, mutate } = useStore();
  const [name, setName] = useState('');
  const setField = (id: string, patch: Partial<(typeof db.paddocks)[number]>) =>
    mutate((d) => {
      const x = d.paddocks.find((y) => y.id === id);
      if (x) Object.assign(x, patch);
    });
  return (
    <>
      <Small style={{ marginBottom: space.md }}>
        Your turnout fields. Put a horse in a field from its page; owners and you both set its winter and summer turnout.
      </Small>
      {db.paddocks.map((p) => {
        const horses = db.horses.filter((h) => h.paddockId === p.id);
        return (
          <Card key={p.id} style={{ marginBottom: space.md }}>
            <Row style={{ justifyContent: 'space-between', marginBottom: space.sm }}>
              <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.ink, flex: 1 }}>{p.name}</Text>
              <Pill
                tone={p.resting ? 'saddle' : 'moss'}
                label={p.resting ? 'Resting' : `${horses.length} ${horses.length === 1 ? 'horse' : 'horses'}`}
              />
              <IconButton
                name="trash-2"
                color={colors.faint}
                onPress={() =>
                  confirm(
                    horses.length
                      ? `Remove ${p.name}? ${horses.map((h) => h.name).join(', ')} will need a new field.`
                      : `Remove ${p.name}?`,
                    () =>
                      mutate((d) => {
                        d.paddocks = d.paddocks.filter((x) => x.id !== p.id);
                        for (const h of d.horses) if (h.paddockId === p.id) h.paddockId = undefined;
                      }),
                    'Remove field',
                  )
                }
              />
            </Row>
            <Field
              label="Notes"
              value={p.notes}
              onChangeText={(v) => setField(p.id, { notes: v })}
              placeholder="e.g. Geldings, electric fence"
            />
            <Toggle label="Resting" value={p.resting} onChange={(v) => setField(p.id, { resting: v })} />
          </Card>
        );
      })}
      <Row>
        <View style={{ flex: 1 }}>
          <Field label="New field" value={name} onChangeText={setName} placeholder="e.g. Bottom paddock" />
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
    </>
  );
}

/** Who teaches, where, and the price. */
function Lessons() {
  const { db, mutate } = useStore();
  const [instructor, setInstructor] = useState(db.yard.instructor);
  return (
    <>
      <Field
        label="Instructor"
        value={instructor}
        onChangeText={setInstructor}
        onBlur={() =>
          mutate((d) => {
            d.yard.instructor = instructor.trim() || d.yard.instructor;
          })
        }
      />
      <Chips
        label="Lessons are held in"
        options={db.yard.arenas}
        value={db.yard.lessonArena}
        onChange={(a) =>
          mutate((d) => {
            d.yard.lessonArena = a;
          })
        }
      />
      <LessonPrice />
      <Button variant="secondary" icon="calendar" label="Offer lesson times" onPress={() => router.push('/lessons')} />
    </>
  );
}

/** The yard owner's settings, in tabs. */
function YardSettings() {
  const { db } = useStore();
  const params = useLocalSearchParams<{ tab?: string }>();
  const tabs = SETTINGS_TABS.filter((t) => (t === 'Lessons' ? on(db, 'lessons') : true));
  const [tab, setTab] = useState<Tab>(tabs.find((t) => t === params.tab) ?? 'About');
  return (
    <>
      <Stack.Screen options={{ title: 'Yard settings' }} />
      <Screen>
        <TabStrip tab={tab} onTab={setTab} tabs={tabs} />
        {tab === 'About' && <About />}
        {tab === 'Livery Types' && (
          <>
            <Small style={{ marginBottom: space.md }}>
              Monthly price for each livery type. The yard owner sets each horse's livery on its page. Changes save as you type.
            </Small>
            <LiveryPrices />
          </>
        )}
        {tab === 'Barns' && <Barns />}
        {tab === 'Turnout' && <Turnout />}
        {tab === 'Lessons' && <Lessons />}
        {tab === 'Services' && (
          <>
            <Small style={{ marginBottom: space.md }}>
              Extras you charge for. They fill in invoices with one tap; ones marked “owners can request” appear for owners.
            </Small>
            <ServicePrices />
          </>
        )}
        <Spacer h={space.xl} />
      </Screen>
    </>
  );
}

export default only(['yard'], YardSettings);
