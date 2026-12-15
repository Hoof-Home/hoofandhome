import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, Card, Icon, Row, Small } from '@/components/ui';
import { useMe, useStore } from '@/data/store';
import type { LayoutScreen } from '@/data/types';
import { colors, fonts, space } from '@/theme';

export type ArrangedSection = { key: string; title: string; node: React.ReactNode };

/** Puts sections in the person's saved order. Keys they haven't placed yet keep their usual spot at the end. */
export function inOrder<T extends { key: string }>(items: T[], saved?: string[]): T[] {
  if (!saved?.length) return items;
  const rank = (k: string) => {
    const i = saved.indexOf(k);
    return i === -1 ? saved.length + items.findIndex((x) => x.key === k) : i;
  };
  return [...items].sort((a, b) => rank(a.key) - rank(b.key));
}

/**
 * Sections someone can put in their own order: "Arrange sections" shows the list with up and down
 * arrows. The order is saved for that person, so each user sees the screen their way.
 */
export function Arranged({
  screen,
  sections,
  canArrange = true,
}: {
  screen: LayoutScreen;
  sections: ArrangedSection[];
  canArrange?: boolean;
}) {
  const { mutate } = useStore();
  const me = useMe();
  const [arranging, setArranging] = useState(false);
  const all = inOrder(sections, me.layout?.[screen]);
  const shown = all.filter((s) => s.node !== null && s.node !== false && s.node !== undefined);

  const save = (keys: string[] | undefined) =>
    mutate((d) => {
      const u = d.users.find((x) => x.id === me.id);
      if (!u) return;
      u.layout = { ...u.layout, [screen]: keys };
    });
  const move = (key: string, by: -1 | 1) => {
    const keys = shown.map((s) => s.key);
    const i = keys.indexOf(key);
    const j = i + by;
    if (j < 0 || j >= keys.length) return;
    [keys[i], keys[j]] = [keys[j], keys[i]];
    // Keep sections hidden right now (e.g. no documents yet) after the ones on show.
    save([...keys, ...all.map((s) => s.key).filter((k) => !keys.includes(k))]);
  };

  return (
    <>
      {canArrange && arranging && (
        <Card style={{ marginBottom: space.xl, paddingVertical: space.sm }}>
          <Row style={{ justifyContent: 'space-between', marginBottom: space.sm }}>
            <Text style={{ fontFamily: fonts.sansBold, fontSize: 15, color: colors.ink }}>Arrange sections</Text>
            <Small>Only changes your view</Small>
          </Row>
          {shown.map((s, i) => (
            <Row
              key={s.key}
              style={{
                paddingVertical: 8,
                borderTopWidth: i ? 0.5 : 0,
                borderTopColor: colors.stone,
                justifyContent: 'space-between',
              }}
            >
              <Text style={{ flex: 1, fontFamily: fonts.sansMedium, fontSize: 14, color: colors.ink }}>{s.title}</Text>
              <Arrow icon="arrow-up" label={`Move ${s.title} up`} disabled={i === 0} onPress={() => move(s.key, -1)} />
              <Arrow
                icon="arrow-down"
                label={`Move ${s.title} down`}
                disabled={i === shown.length - 1}
                onPress={() => move(s.key, 1)}
              />
            </Row>
          ))}
          <Row style={{ marginTop: space.sm }}>
            <Button small icon="check" label="Done" onPress={() => setArranging(false)} />
            <Button small variant="ghost" label="Reset order" onPress={() => save(undefined)} />
          </Row>
        </Card>
      )}
      {shown.map((s) => (
        <React.Fragment key={s.key}>{s.node}</React.Fragment>
      ))}
      {canArrange && !arranging && (
        <Button small variant="ghost" icon="list" label="Arrange sections" onPress={() => setArranging(true)} />
      )}
    </>
  );
}

function Arrow({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: 'arrow-up' | 'arrow-down';
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      hitSlop={6}
      style={{ padding: 8, opacity: disabled ? 0.25 : 1 }}
    >
      <Icon name={icon} size={18} color={colors.forest} />
    </Pressable>
  );
}
