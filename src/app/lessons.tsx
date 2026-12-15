import { Stack, router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { DayStrip } from '@/components/shared';
import {
  Body,
  Button,
  Card,
  Chips,
  Empty,
  Field,
  ListItem,
  Pill,
  Row,
  Screen,
  Section,
  Small,
  Spacer,
  confirm,
} from '@/components/ui';
import { notifyLessonsAdded } from '@/data/notify';
import { useMe, useStore } from '@/data/store';
import type { DB, Lesson } from '@/data/types';
import { addDays, formatDate, halfHours, lessonLabel, money, relativeDay, today, uid } from '@/data/util';
import { colors, fonts, radius, space } from '@/theme';
import { only } from '@/components/guards';

/** Lessons: the yard owner opens 30-minute slots; horse owners book them. */
function Lessons() {
  const me = useMe();
  return (
    <>
      <Stack.Screen options={{ title: me.role === 'yard' ? 'Lesson diary' : 'Book a lesson' }} />
      {me.role === 'yard' ? <YardLessons /> : <OwnerLessons />}
    </>
  );
}

/** Posts a note into the owner's conversation with the yard. */
function tell(d: DB, ownerId: string, fromId: string, body: string, fromYard: boolean) {
  const now = new Date().toISOString();
  let t = d.threads.find((x) => x.ownerId === ownerId);
  if (!t) {
    t = { id: uid('th'), ownerId, messages: [], lastReadByOwner: '', lastReadByYard: '' };
    d.threads.push(t);
  }
  t.messages.push({ id: uid('m'), fromId, body, at: now });
  if (fromYard) t.lastReadByYard = now;
  else t.lastReadByOwner = now;
}

const when = (l: Lesson) => `${formatDate(l.date)}, ${lessonLabel(l.time)}`;

/** A lesson is still ahead if its day is later, or it starts later today. */
function upcoming(l: Lesson): boolean {
  const t = today();
  if (l.date !== t) return l.date > t;
  const [h, m] = l.time.split(':').map(Number);
  const now = new Date();
  return h * 60 + m > now.getHours() * 60 + now.getMinutes();
}

/* ---------------- Yard owner: choose which days and times are available ---------------- */

function YardLessons() {
  const params = useLocalSearchParams<{ date?: string }>();
  const { db, mutate } = useStore();
  const me = useMe();
  const [date, setDate] = useState(params.date ?? today());
  const times = halfHours(db.yard.arenaOpenHour, db.yard.arenaCloseHour);
  const dayLessons = db.lessons.filter((l) => l.date === date);
  const openCount = (d: string) => db.lessons.filter((l) => l.date === d && !l.booking && upcoming(l)).length;
  const marked = Object.fromEntries(Array.from({ length: 21 }, (_, i) => addDays(today(), i)).map((d) => [d, openCount(d)]));
  const booked = db.lessons.filter((l) => l.booking && upcoming(l)).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
  const weekday = formatDate(date).split(' ')[0];

  const arenaBlock = (time: string) =>
    db.bookings.find((b) => b.arena === db.yard.lessonArena && b.date === date && b.hour === Number(time.slice(0, 2)));

  const toggle = (time: string) => {
    const existing = dayLessons.find((l) => l.time === time);
    const blocked = arenaBlock(time);
    if (!existing && blocked) {
      confirm(
        `The ${db.yard.lessonArena.toLowerCase()} is blocked at ${time} (${blocked.note ?? 'yard use'}). Offer a lesson anyway?`,
        () =>
          mutate((d) => {
            d.lessons.push({ id: uid('ls'), date, time });
            notifyLessonsAdded(d, [date]);
          }),
        'Offer lesson',
      );
      return;
    }
    if (existing?.booking) {
      const who = db.users.find((u) => u.id === existing.booking!.ownerId);
      confirm(
        `Cancel ${who?.name.split(' ')[0] ?? 'this'}'s lesson at ${existing.time}? They'll get a message.`,
        () =>
          mutate((d) => {
            const l = d.lessons.find((x) => x.id === existing.id);
            if (!l?.booking) return;
            tell(
              d,
              l.booking.ownerId,
              me.id,
              `Sorry — your lesson on ${when(l)} has been cancelled. Please pick another time.`,
              true,
            );
            l.booking = undefined;
          }),
        'Cancel lesson',
      );
      return;
    }
    mutate((d) => {
      if (existing) d.lessons = d.lessons.filter((l) => l.id !== existing.id);
      else {
        d.lessons.push({ id: uid('ls'), date, time });
        notifyLessonsAdded(d, [date]);
      }
    });
  };

  const repeatWeekly = (weeks: number) =>
    mutate((d) => {
      const open = d.lessons.filter((l) => l.date === date).map((l) => l.time);
      const added = new Set<string>();
      for (let w = 1; w <= weeks; w++) {
        const target = addDays(date, 7 * w);
        for (const time of open) {
          if (!d.lessons.some((l) => l.date === target && l.time === time)) {
            d.lessons.push({ id: uid('ls'), date: target, time });
            added.add(target);
          }
        }
      }
      notifyLessonsAdded(d, [...added]);
    });

  const clearDay = () =>
    mutate((d) => {
      d.lessons = d.lessons.filter((l) => l.date !== date || !!l.booking);
    });

  return (
    <Screen>
      <Section title="Booked lessons">
        {booked.length === 0 ? (
          <Empty icon="user-check" text="No lessons booked yet." />
        ) : (
          <Card style={{ paddingVertical: 0 }}>
            {booked.map((l, i) => {
              const who = db.users.find((u) => u.id === l.booking!.ownerId);
              const horse = db.horses.find((h) => h.id === l.booking!.horseId);
              return (
                <ListItem
                  key={l.id}
                  last={i === booked.length - 1}
                  title={`${relativeDay(l.date)} · ${lessonLabel(l.time)}`}
                  subtitle={[who?.name, horse?.name, l.booking!.notes].filter(Boolean).join(' · ')}
                  onPress={() => setDate(l.date)}
                  right={l.booking!.invoiced ? <Pill tone="moss" label="Invoiced" /> : undefined}
                />
              );
            })}
          </Card>
        )}
      </Section>

      <Card tone="moss" style={{ marginBottom: space.lg }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.sansBold, fontSize: 14, color: colors.forest }}>
              30-minute lessons · {money(db.yard.lessonPrice)}
            </Text>
            <Small>
              With {db.yard.instructor || 'the yard'} in the {db.yard.lessonArena.toLowerCase()} · on the hour or half past
            </Small>
          </View>
          <Button small variant="secondary" label="Change" onPress={() => router.push('/yard-settings?tab=Lessons')} />
        </Row>
      </Card>

      <DayStrip value={date} onChange={setDate} marked={marked} />

      <Section
        title={`${relativeDay(date) === formatDate(date) ? '' : `${relativeDay(date)} · `}${formatDate(date, { year: true })}`}
      >
        <Small style={{ marginBottom: space.md }}>Tap a time to offer it as a lesson. Tap again to take it away.</Small>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {times.map((time) => {
            const l = dayLessons.find((x) => x.time === time);
            const who = l?.booking ? db.users.find((u) => u.id === l.booking!.ownerId) : undefined;
            const arenaBusy = !!arenaBlock(time);
            const bg = l?.booking ? colors.saddle : l ? colors.forest : colors.paper;
            const fg = l ? colors.cream : colors.ink;
            return (
              <Pressable
                key={time}
                onPress={() => toggle(time)}
                style={({ pressed }) => ({
                  width: '31.5%',
                  paddingVertical: 10,
                  paddingHorizontal: 8,
                  borderRadius: radius.sm,
                  backgroundColor: bg,
                  borderWidth: l ? 0 : 1,
                  borderColor: colors.stone,
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <Text style={{ fontFamily: fonts.sansBold, fontSize: 14, color: fg }}>{time}</Text>
                <Text numberOfLines={1} style={{ fontFamily: fonts.sans, fontSize: 11, color: l ? colors.cream : colors.faint }}>
                  {who ? who.name.split(' ')[0] : l ? 'Open' : arenaBusy ? 'Arena blocked' : 'Closed'}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Row style={{ marginTop: space.lg, flexWrap: 'wrap' }}>
          <Button
            small
            variant="secondary"
            icon="repeat"
            label={`Repeat every ${weekday} (4 weeks)`}
            onPress={() => repeatWeekly(4)}
            disabled={!dayLessons.length}
          />
          <Button
            small
            variant="secondary"
            icon="x"
            label="Clear open times"
            onPress={clearDay}
            disabled={!dayLessons.some((l) => !l.booking)}
          />
        </Row>
      </Section>
    </Screen>
  );
}

/* ---------------- Horse owner: pick an open time and book it ---------------- */

function OwnerLessons() {
  const params = useLocalSearchParams<{ date?: string }>();
  const { db, mutate } = useStore();
  const me = useMe();
  const horses = db.horses.filter((h) => h.ownerId === me.id);
  const openOn = (d: string) => db.lessons.filter((l) => l.date === d && !l.booking && upcoming(l));
  const firstOpen = Array.from({ length: 21 }, (_, i) => addDays(today(), i)).find((d) => openOn(d).length);
  const [date, setDate] = useState(params.date ?? firstOpen ?? today());
  const [chosen, setChosen] = useState<string | undefined>();
  const [horseId, setHorseId] = useState<string | undefined>(horses[0]?.id);
  const [notes, setNotes] = useState('');

  const marked = Object.fromEntries(Array.from({ length: 21 }, (_, i) => addDays(today(), i)).map((d) => [d, openOn(d).length]));
  const offered = db.lessons.filter((l) => l.date === date && upcoming(l)).sort((a, b) => (a.time < b.time ? -1 : 1));
  const mine = db.lessons
    .filter((l) => l.booking?.ownerId === me.id && upcoming(l))
    .sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
  const lesson = db.lessons.find((l) => l.id === chosen);
  const horseName = (id?: string) => db.horses.find((h) => h.id === id)?.name;

  const book = () => {
    if (!lesson) return;
    mutate((d) => {
      const l = d.lessons.find((x) => x.id === lesson.id);
      if (!l || l.booking) return; // someone else got there first
      l.booking = {
        ownerId: me.id,
        horseId,
        notes: notes.trim() || undefined,
        bookedAt: new Date().toISOString(),
        invoiced: false,
      };
      tell(
        d,
        me.id,
        me.id,
        `Lesson booked: ${when(l)}${horseId ? ` with ${horseName(horseId)}` : ''}${notes.trim() ? ` — ${notes.trim()}` : ''}`,
        false,
      );
    });
    setChosen(undefined);
    setNotes('');
  };

  const cancel = (l: Lesson) =>
    confirm(
      `Cancel your lesson on ${when(l)}?`,
      () =>
        mutate((d) => {
          const x = d.lessons.find((y) => y.id === l.id);
          if (!x?.booking) return;
          x.booking = undefined;
          tell(d, me.id, me.id, `I've cancelled my lesson on ${when(x)}.`, false);
        }),
      'Cancel lesson',
    );

  return (
    <Screen>
      <Card tone="moss" style={{ marginBottom: space.lg }}>
        <Text style={{ fontFamily: fonts.sansBold, fontSize: 14, color: colors.forest }}>
          30-minute lessons · {money(db.yard.lessonPrice)}
        </Text>
        <Small>
          With {db.yard.instructor || 'the yard'} in the {db.yard.lessonArena.toLowerCase()}. Added to your next invoice.
        </Small>
      </Card>

      {mine.length > 0 && (
        <Section title="Your lessons">
          <Card style={{ paddingVertical: 0 }}>
            {mine.map((l, i) => (
              <ListItem
                key={l.id}
                last={i === mine.length - 1}
                title={`${relativeDay(l.date)} · ${lessonLabel(l.time)}`}
                subtitle={
                  [horseName(l.booking!.horseId), l.booking!.notes].filter(Boolean).join(' · ') ||
                  formatDate(l.date, { year: true })
                }
                right={<Button small variant="secondary" label="Cancel" onPress={() => cancel(l)} />}
              />
            ))}
          </Card>
        </Section>
      )}

      <Section title="Choose a day">
        <DayStrip
          value={date}
          onChange={(d) => {
            setDate(d);
            setChosen(undefined);
          }}
          marked={marked}
        />
        <Small style={{ marginBottom: space.md }}>{formatDate(date, { year: true })}</Small>
        {offered.length === 0 ? (
          <Empty icon="calendar" text="No lessons this day. Days with free lessons show a count above." />
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {offered.map((l) => {
              const sel = l.id === chosen;
              const yours = l.booking?.ownerId === me.id;
              const taken = !!l.booking;
              const bg = sel ? colors.forest : yours ? colors.moss : taken ? colors.oat : colors.paper;
              const fg = sel ? colors.cream : taken && !yours ? colors.faint : colors.ink;
              return (
                <Pressable
                  key={l.id}
                  disabled={taken}
                  onPress={() => setChosen(sel ? undefined : l.id)}
                  style={{
                    width: '31.5%',
                    paddingVertical: 12,
                    alignItems: 'center',
                    borderRadius: radius.sm,
                    backgroundColor: bg,
                    borderWidth: 1,
                    borderColor: sel ? colors.forest : taken ? colors.oat : colors.stone,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: fonts.sansBold,
                      fontSize: 15,
                      color: fg,
                      textDecorationLine: taken && !yours ? 'line-through' : 'none',
                    }}
                  >
                    {l.time}
                  </Text>
                  <Text
                    style={{
                      fontFamily: fonts.sans,
                      fontSize: 11,
                      color: sel ? colors.cream : yours ? colors.forest : colors.faint,
                    }}
                  >
                    {yours ? 'Your lesson' : taken ? 'Booked' : '30 min · free'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </Section>

      {lesson && (
        <Section title="Your booking">
          <Card>
            <Text style={{ fontFamily: fonts.serif, fontSize: 22, color: colors.ink }}>{lessonLabel(lesson.time)}</Text>
            <Body muted>
              {formatDate(lesson.date, { year: true })} · {money(db.yard.lessonPrice)}
            </Body>
            <Spacer h={space.md} />
            {horses.length > 1 && (
              <Chips
                label="Horse"
                options={horses.map((h) => h.name)}
                value={horseName(horseId)}
                onChange={(n) => setHorseId(horses.find((h) => h.name === n)?.id)}
              />
            )}
            <Field
              label="Anything to work on? (optional)"
              value={notes}
              onChangeText={setNotes}
              placeholder="e.g. Canter transitions, jumping a course"
            />
            <Button icon="check" label={`Book ${lesson.time} lesson`} onPress={book} />
          </Card>
        </Section>
      )}
    </Screen>
  );
}

export default only(['yard', 'owner'], Lessons, 'lessons');
