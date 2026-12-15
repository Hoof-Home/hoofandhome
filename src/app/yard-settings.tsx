import { Stack, router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Chips, Field, IconButton, ListItem, Row, Screen, Section, Small, Spacer, confirm } from '@/components/ui';
import { useStore } from '@/data/store';
import type { LiveryType } from '@/data/types';
import { barnsOf, horseBarn, money, uid } from '@/data/util';
import { colors, space } from '@/theme';
import { only } from '@/components/guards';
import { on } from '@/data/features';

/** Yard details, arenas and the price list of extra services. */
function YardSettings() {
  const { db, mutate } = useStore();
  const [yard, setYard] = useState({ ...db.yard, arenasText: db.yard.arenas.join(', ') });
  const [lesson, setLesson] = useState({
    instructor: db.yard.instructor,
    arena: db.yard.lessonArena,
  });
  const arenaList = yard.arenasText
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean);
  const [barnName, setBarnName] = useState('');
  const barns = barnsOf(db);

  const saveYard = () =>
    mutate((d) => {
      d.yard = {
        ...d.yard, // keeps barns, features and anything else set elsewhere
        name: yard.name,
        address: yard.address,
        about: yard.about,
        arenas: arenaList,
        arenaOpenHour: Math.min(23, Number(yard.arenaOpenHour) || 7),
        arenaCloseHour: Math.min(24, Number(yard.arenaCloseHour) || 20),
        instructor: lesson.instructor.trim() || d.yard.instructor,
        features: d.yard.features,
        lessonArena: arenaList.includes(lesson.arena) ? lesson.arena : (arenaList[0] ?? ''),
      };
    });

  return (
    <>
      <Stack.Screen options={{ title: 'Yard settings' }} />
      <Screen>
        <Section title="Your yard">
          <Field label="Yard name" value={yard.name} onChangeText={(v) => setYard({ ...yard, name: v })} />
          <Field label="Address" value={yard.address} onChangeText={(v) => setYard({ ...yard, address: v })} />
          <Field label="About" multiline value={yard.about} onChangeText={(v) => setYard({ ...yard, about: v })} />
          <Field
            label="Arenas (comma separated)"
            value={yard.arenasText}
            onChangeText={(v) => setYard({ ...yard, arenasText: v })}
          />
          <Row>
            <View style={{ flex: 1 }}>
              <Field
                label="Arena opens (hour)"
                keyboardType="number-pad"
                value={String(yard.arenaOpenHour)}
                onChangeText={(v) => setYard({ ...yard, arenaOpenHour: Number(v.replace(/\D/g, '')) })}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label="Arena closes (hour)"
                keyboardType="number-pad"
                value={String(yard.arenaCloseHour)}
                onChangeText={(v) => setYard({ ...yard, arenaCloseHour: Number(v.replace(/\D/g, '')) })}
              />
            </View>
          </Row>
        </Section>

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

        <Section title="Pricing">
          <Button
            variant="secondary"
            icon="tag"
            label="Livery, lesson and service prices"
            onPress={() => router.push('/pricing')}
          />
        </Section>

        {on(db, 'lessons') && (
          <Section title="Lessons">
            <Field label="Instructor" value={lesson.instructor} onChangeText={(v) => setLesson({ ...lesson, instructor: v })} />
            <Chips
              label="Lessons are held in"
              options={arenaList}
              value={lesson.arena}
              onChange={(a) => setLesson({ ...lesson, arena: a })}
            />
          </Section>
        )}
        <Button label="Save yard details" onPress={saveYard} />
        <Spacer h={space.xl} />
      </Screen>
    </>
  );
}

export default only(['yard'], YardSettings);
