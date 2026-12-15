import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Chips, Field, IconButton, ListItem, Row, Screen, Section } from '@/components/ui';
import { useStore } from '@/data/store';
import type { LiveryType } from '@/data/types';
import { money, uid } from '@/data/util';
import { colors } from '@/theme';
import { only } from '@/components/guards';

/** Yard details, arenas and the price list of extra services. */
function YardSettings() {
  const { db, mutate } = useStore();
  const [yard, setYard] = useState({ ...db.yard, arenasText: db.yard.arenas.join(', ') });
  const [prices, setPrices] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(db.yard.liveryPrices).map(([k, v]) => [k, String(v)])),
  );
  const [lesson, setLesson] = useState({
    price: String(db.yard.lessonPrice),
    instructor: db.yard.instructor,
    arena: db.yard.lessonArena,
  });
  const arenaList = yard.arenasText
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean);
  const [svc, setSvc] = useState({ name: '', price: '', unit: 'each' });

  const saveYard = () =>
    mutate((d) => {
      d.yard = {
        name: yard.name,
        address: yard.address,
        about: yard.about,
        arenas: arenaList,
        arenaOpenHour: Math.min(23, Number(yard.arenaOpenHour) || 7),
        arenaCloseHour: Math.min(24, Number(yard.arenaCloseHour) || 20),
        liveryPrices: Object.fromEntries(Object.keys(d.yard.liveryPrices).map((k) => [k, Number(prices[k]) || 0])) as Record<
          LiveryType,
          number
        >,
        lessonPrice: Number(lesson.price) || 0,
        instructor: lesson.instructor.trim() || d.yard.instructor,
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

        <Section title="Monthly livery prices">
          {Object.keys(db.yard.liveryPrices).map((k) => (
            <Field
              key={k}
              label={`${k} livery (£ per month)`}
              keyboardType="decimal-pad"
              value={prices[k] ?? ''}
              onChangeText={(v) => setPrices((p) => ({ ...p, [k]: v.replace(/[^\d.]/g, '') }))}
            />
          ))}
        </Section>

        <Section title="Lessons">
          <Field
            label="Lesson price (£ per 30 min)"
            keyboardType="decimal-pad"
            value={lesson.price}
            onChangeText={(v) => setLesson({ ...lesson, price: v.replace(/[^\d.]/g, '') })}
          />
          <Field label="Instructor" value={lesson.instructor} onChangeText={(v) => setLesson({ ...lesson, instructor: v })} />
          <Chips
            label="Lessons are held in"
            options={arenaList}
            value={lesson.arena}
            onChange={(a) => setLesson({ ...lesson, arena: a })}
          />
          <Button label="Save yard details" onPress={saveYard} />
        </Section>

        <Section title="Services & prices">
          <Card style={{ paddingVertical: 0 }}>
            {db.services.map((s, i) => (
              <ListItem
                key={s.id}
                last={i === db.services.length - 1}
                title={s.name}
                subtitle={`${money(s.price)} ${s.unit}`}
                right={
                  <IconButton
                    name="trash-2"
                    color={colors.faint}
                    onPress={() =>
                      mutate((d) => {
                        d.services = d.services.filter((x) => x.id !== s.id);
                      })
                    }
                  />
                }
              />
            ))}
          </Card>
        </Section>
        <Section title="Add a service">
          <Field
            label="Name"
            value={svc.name}
            onChangeText={(v) => setSvc({ ...svc, name: v })}
            placeholder="e.g. Bath & groom"
          />
          <Row>
            <View style={{ flex: 1 }}>
              <Field
                label="Price (£)"
                keyboardType="decimal-pad"
                value={svc.price}
                onChangeText={(v) => setSvc({ ...svc, price: v.replace(/[^\d.]/g, '') })}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label="Per"
                value={svc.unit}
                onChangeText={(v) => setSvc({ ...svc, unit: v })}
                placeholder="each / per day"
              />
            </View>
          </Row>
          <Button
            variant="secondary"
            icon="plus"
            label="Add service"
            disabled={!svc.name.trim() || !svc.price}
            onPress={() => {
              mutate((d) => {
                d.services.push({
                  id: uid('sv'),
                  name: svc.name.trim(),
                  price: Number(svc.price),
                  unit: svc.unit.trim() || 'each',
                });
              });
              setSvc({ name: '', price: '', unit: 'each' });
            }}
          />
        </Section>
      </Screen>
    </>
  );
}

export default only(['yard'], YardSettings);
