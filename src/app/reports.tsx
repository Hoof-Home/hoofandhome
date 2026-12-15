import { Stack } from 'expo-router';
import React, { useState } from 'react';
import { Platform, Share, Text } from 'react-native';

import { only } from '@/components/guards';
import { Button, Card, Chips, Row, Screen, Section, Small, Spacer } from '@/components/ui';
import { useStore } from '@/data/store';
import { BEDDINGS, FORAGES } from '@/data/types';
import type { Horse } from '@/data/types';
import { barnsOf, horseBarn } from '@/data/util';
import { colors, fonts, space } from '@/theme';

type Group = { label: string; horses: Horse[]; detail: (h: Horse) => string };

/** Forage and bedding usage across the yard, so the yard owner can plan orders. */
function Reports() {
  const { db } = useStore();
  const [barn, setBarn] = useState('All barns');
  const horses = db.horses.filter((h) => barn === 'All barns' || horseBarn(db, h) === barn);
  const ownerName = (h: Horse) => db.users.find((u) => u.id === h.ownerId)?.name ?? '';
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

  // Just the number of horses on each option.
  const renderGroups = (groups: Group[], unset: string) => {
    const shown = groups.filter((g) => g.label !== 'Not set');
    const notSet = groups.find((g) => g.label === 'Not set')?.horses.length ?? 0;
    return (
      <>
        <Card style={{ paddingVertical: 0 }}>
          {shown.map((g, i) => (
            <Row
              key={g.label}
              style={{
                justifyContent: 'space-between',
                paddingVertical: 14,
                borderBottomWidth: i === shown.length - 1 ? 0 : 0.5,
                borderBottomColor: colors.stone,
              }}
            >
              <Text style={{ fontFamily: fonts.sansBold, fontSize: 15, color: colors.ink }}>{g.label}</Text>
              <Text
                accessibilityLabel={`${g.label}: ${g.horses.length}`}
                style={{ fontFamily: fonts.serif, fontSize: 24, color: colors.forest }}
              >
                {g.horses.length}
              </Text>
            </Row>
          ))}
        </Card>
        {notSet > 0 && (
          <Small style={{ marginTop: 6 }}>
            {notSet} {notSet === 1 ? 'horse has' : 'horses have'} no {unset} set.
          </Small>
        )}
      </>
    );
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Usage reports' }} />
      <Screen>
        <Small style={{ marginBottom: space.md }}>
          How many horses are on each, from their feeding and bedding details. Use it to plan hay, haylage and bedding orders.
        </Small>
        <Chips label="Barn" options={['All barns', ...barnsOf(db)]} value={barn} onChange={setBarn} />
        <Section title="Hay & haylage">
          {renderGroups(forage, 'hay or haylage')}
          {both > 0 && (
            <Small style={{ marginTop: 6 }}>{both === 1 ? '1 horse is' : `${both} horses are`} on both hay and haylage.</Small>
          )}
        </Section>
        <Section title="Bedding">{renderGroups(bedding, 'bedding')}</Section>
        <Button variant="secondary" icon="download" label="Export as spreadsheet (CSV)" onPress={exportCsv} />
        <Spacer h={space.xl} />
      </Screen>
    </>
  );
}

export default only(['yard'], Reports);
