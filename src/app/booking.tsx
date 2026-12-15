import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Chips, Field, Icon, Row, Screen, Small, Spacer, confirm } from '@/components/ui';
import { useMe, useStore } from '@/data/store';
import { addDays, formatDate, hourLabel, parseDate, today, uid } from '@/data/util';
import { colors, fonts, radius, space } from '@/theme';

/** Arena booking: one-hour slots across the yard's opening hours. */
export default function Booking() {
  const params = useLocalSearchParams<{ date?: string }>();
  const { db, mutate } = useStore();
  const me = useMe();
  const isYard = me.role === 'yard';
  const [date, setDate] = useState(params.date ?? today());
  const [arena, setArena] = useState(db.yard.arenas[0]);
  const myHorses = db.horses.filter((h) => h.ownerId === me.id);
  const [horseId, setHorseId] = useState<string | undefined>(myHorses[0]?.id);
  const [yardNote, setYardNote] = useState('Yard use');

  const days = Array.from({ length: 21 }, (_, i) => addDays(today(), i));
  const hours = Array.from({ length: db.yard.arenaCloseHour - db.yard.arenaOpenHour }, (_, i) => db.yard.arenaOpenHour + i);
  const nowHour = new Date().getHours();

  const book = (hour: number) =>
    mutate((d) => {
      d.bookings.push(
        isYard
          ? { id: uid('b'), arena, date, hour, ownerId: me.id, note: yardNote.trim() || 'Yard use' }
          : { id: uid('b'), arena, date, hour, ownerId: me.id, horseId },
      );
    });

  const cancel = (id: string) =>
    mutate((d) => {
      d.bookings = d.bookings.filter((b) => b.id !== id);
    });

  return (
    <>
      <Stack.Screen options={{ title: 'Arena booking' }} />
      <Screen>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: space.sm, paddingBottom: space.md }}
        >
          {days.map((d) => {
            const sel = d === date;
            const dt = parseDate(d);
            return (
              <Pressable
                key={d}
                onPress={() => setDate(d)}
                style={{
                  width: 54,
                  paddingVertical: 10,
                  alignItems: 'center',
                  borderRadius: radius.md,
                  backgroundColor: sel ? colors.forest : colors.paper,
                  borderWidth: 0.5,
                  borderColor: sel ? colors.forest : colors.stone,
                }}
              >
                <Text style={{ fontFamily: fonts.sansMedium, fontSize: 11, color: sel ? colors.cream : colors.muted }}>
                  {formatDate(d).split(' ')[0]}
                </Text>
                <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: sel ? colors.cream : colors.ink }}>
                  {dt.getDate()}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {db.yard.arenas.length > 1 && <Chips options={db.yard.arenas} value={arena} onChange={setArena} />}
        {!isYard && myHorses.length > 1 && (
          <Chips
            label="Riding"
            options={myHorses.map((h) => h.name)}
            value={myHorses.find((h) => h.id === horseId)?.name}
            onChange={(n) => setHorseId(myHorses.find((h) => h.name === n)?.id)}
          />
        )}
        {isYard && (
          <Field
            label="Label for blocked slots"
            value={yardNote}
            onChangeText={setYardNote}
            hint="Tap a free slot to block it, e.g. for harrowing or a lesson."
          />
        )}

        <Small style={{ marginBottom: space.sm }}>
          {formatDate(date, { year: true })} ·{' '}
          {isYard ? 'tap a booking to remove it' : 'tap a free slot to book, tap yours to cancel'}
        </Small>

        <View style={{ gap: 6 }}>
          {hours.map((h) => {
            const b = db.bookings.find((x) => x.date === date && x.hour === h && x.arena === arena);
            const past = date === today() && h <= nowHour - 1;
            const mine = b?.ownerId === me.id;
            const who = b ? db.users.find((u) => u.id === b.ownerId) : undefined;
            const horse = b?.horseId ? db.horses.find((x) => x.id === b.horseId) : undefined;
            const label = !b
              ? past
                ? '—'
                : 'Free'
              : (b.note ??
                (mine
                  ? `You${horse ? ` · ${horse.name}` : ''}`
                  : isYard
                    ? `${who?.name}${horse ? ` · ${horse.name}` : ''}`
                    : `Booked · ${who?.name.split(' ')[0]}`));
            const onPress = () => {
              if (past) return;
              if (!b) return book(h);
              if (mine || isYard) confirm(`Cancel ${hourLabel(h)} booking?`, () => cancel(b.id), 'Cancel booking');
            };
            const bg = !b ? colors.paper : mine ? colors.forest : b.note ? colors.saddleSoft : colors.oat;
            const fg = mine ? colors.cream : colors.ink;
            return (
              <Pressable
                key={h}
                onPress={onPress}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  padding: space.md,
                  borderRadius: radius.sm,
                  backgroundColor: bg,
                  borderWidth: 0.5,
                  borderColor: colors.stone,
                  opacity: past ? 0.45 : pressed ? 0.8 : 1,
                })}
              >
                <Text style={{ fontFamily: fonts.sansBold, fontSize: 14, color: fg, width: 96 }}>
                  {hourLabel(h)}–{hourLabel(h + 1)}
                </Text>
                <Text style={{ flex: 1, fontFamily: fonts.sans, fontSize: 14, color: b ? fg : colors.muted }}>{label}</Text>
                {!b && !past && <Icon name="plus" size={16} color={colors.forest} />}
                {(mine || (isYard && b)) && <Icon name="x" size={16} color={fg} />}
              </Pressable>
            );
          })}
        </View>
        <Spacer />
        <Row>
          <Small>
            Open {hourLabel(db.yard.arenaOpenHour)}–{hourLabel(db.yard.arenaCloseHour)}. One-hour slots.
          </Small>
        </Row>
      </Screen>
    </>
  );
}
