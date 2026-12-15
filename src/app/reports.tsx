import { Stack, router } from 'expo-router';
import React, { useState } from 'react';
import { Platform, Share, View } from 'react-native';

import { only } from '@/components/guards';
import { Button, Card, Chips, ListItem, Pill, Screen, Section, Small, Spacer } from '@/components/ui';
import { useStore } from '@/data/store';
import { BEDDINGS, FORAGES } from '@/data/types';
import type { Horse } from '@/data/types';
import { barnsOf, horseBarn } from '@/data/util';
import { space } from '@/theme';

type Group = { label: string; horses: Horse[]; detail: (h: Horse) => string };

/** Forage and bedding usage across the yard, so the yard owner can plan orders. */
function Reports() {
  const { db } = useStore();
  const [barn, setBarn] = useState('All barns');
  const horses = db.horses.filter((h) => barn === 'All barns' || horseBarn(db, h) === barn);
  const ownerName = (h: Horse) => db.users.find((u) => u.id === h.ownerId)?.name ?? '';
  const where = (h: Horse) => [horseBarn(db, h), db.stables.find((s) => s.id === h.stableId)?.name].filter(Boolean).join(' · ');

  const forage: Group[] = [
    ...FORAGES.map((f) => ({
      label: f,
      horses: horses.filter((h) => h.feeding.forage?.includes(f)),
      detail: (h: Horse) => h.feeding.hay,
    })),
    { label: 'Not set', horses: horses.filter((h) => !h.feeding.forage?.length), detail: () => '' },
  ];
  const bedding: Group[] = [
    ...BEDDINGS.map((b) => ({
      label: b,
      horses: horses.filter((h) => h.bedding?.includes(b)),
      detail: (h: Horse) => (b === 'Other' ? (h.beddingOther ?? '') : ''),
    })),
    { label: 'Not set', horses: horses.filter((h) => !h.bedding?.length), detail: () => '' },
  ];
  const both = horses.filter((h) => FORAGES.every((f) => h.feeding.forage?.includes(f))).length;

  const exportCsv = async () => {
    const q = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = [
      [
        'Horse',
        'Owner',
        'Barn',
        'Stable',
        'Winter turnout',
        'Summer turnout',
        'Hay',
        'Haylage',
        'Forage amount',
        'Straw',
        'Shavings',
        'Other bedding',
        'WEC programme',
        'Last WEC',
        'WEC result',
        'Last wormed',
        'Wormer',
      ],
      ...horses.map((h) => [
        h.name,
        ownerName(h),
        horseBarn(db, h) ?? '',
        db.stables.find((s) => s.id === h.stableId)?.name ?? '',
        h.turnoutWinter ?? '',
        h.turnoutSummer ?? '',
        h.feeding.forage?.includes('Hay') ? 'Yes' : '',
        h.feeding.forage?.includes('Haylage') ? 'Yes' : '',
        h.feeding.hay,
        h.bedding?.includes('Straw') ? 'Yes' : '',
        h.bedding?.includes('Shavings') ? 'Yes' : '',
        h.bedding?.includes('Other') ? h.beddingOther || 'Yes' : '',
        h.worming?.wec ? 'Yes' : '',
        h.worming?.lastWec ?? '',
        h.worming?.wecResult ?? '',
        h.worming?.lastWormed ?? '',
        h.worming?.wormer ?? '',
      ]),
    ];
    const csv = rows.map((r) => r.map(q).join(',')).join('\n');
    if (Platform.OS === 'web') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      a.download = 'forage-and-bedding.csv';
      a.click();
    } else {
      await Share.share({ title: 'Forage and bedding', message: csv });
    }
  };

  const renderGroups = (groups: Group[]) =>
    groups
      .filter((g) => g.label !== 'Not set' || g.horses.length > 0)
      .map((g) => (
        <View key={g.label} style={{ marginBottom: space.md }}>
          <Card style={{ paddingVertical: 0 }}>
            <ListItem
              title={g.label}
              subtitle={g.horses.length ? undefined : 'No horses'}
              right={
                <Pill
                  tone={g.label === 'Not set' ? 'rose' : 'moss'}
                  label={`${g.horses.length} ${g.horses.length === 1 ? 'horse' : 'horses'}`}
                />
              }
              last={g.horses.length === 0}
            />
            {g.horses.map((h, i) => (
              <ListItem
                key={h.id}
                last={i === g.horses.length - 1}
                title={h.name}
                subtitle={[where(h), ownerName(h), g.detail(h)].filter(Boolean).join(' · ')}
                onPress={() => router.push(`/horse/${h.id}`)}
              />
            ))}
          </Card>
        </View>
      ));

  return (
    <>
      <Stack.Screen options={{ title: 'Usage reports' }} />
      <Screen>
        <Small style={{ marginBottom: space.md }}>
          What every horse is on, from their owners' feeding and bedding details. Use it to plan hay, haylage and bedding orders.
        </Small>
        <Chips label="Barn" options={['All barns', ...barnsOf(db)]} value={barn} onChange={setBarn} />
        <Section title="Hay & haylage">
          {renderGroups(forage)}
          {both > 0 && <Small>{both === 1 ? '1 horse is' : `${both} horses are`} on both hay and haylage.</Small>}
        </Section>
        <Section title="Bedding">{renderGroups(bedding)}</Section>
        <Button variant="secondary" icon="download" label="Export as spreadsheet (CSV)" onPress={exportCsv} />
        <Spacer h={space.xl} />
      </Screen>
    </>
  );
}

export default only(['yard'], Reports);
