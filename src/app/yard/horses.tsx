import React, { useState } from 'react';
import { TextInput } from 'react-native';

import { HorseCard } from '@/components/shared';
import { Chips, Empty, Screen, Small } from '@/components/ui';
import { useStore } from '@/data/store';
import { barnsOf, horseBarn } from '@/data/util';
import { colors, fonts, radius, space } from '@/theme';

const ALL = 'All';
const VET = 'Vet care';

/** Every horse on the yard, for the yard owner and staff: search by horse or owner, filter by barn. */
export default function AllHorses() {
  const { db } = useStore();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(ALL);
  const q = query.trim().toLowerCase();
  const ownerName = (id: string) => db.users.find((u) => u.id === id)?.name ?? '';
  const horses = db.horses
    .filter((h) => filter === ALL || (filter === VET ? h.underVetCare : horseBarn(db, h) === filter))
    .filter((h) => !q || h.name.toLowerCase().includes(q) || ownerName(h.ownerId).toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Screen>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search horses or owners"
        placeholderTextColor={colors.faint}
        accessibilityLabel="Search horses or owners"
        style={{
          paddingVertical: 12,
          paddingHorizontal: 14,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.stone,
          backgroundColor: colors.white,
          fontFamily: fonts.sans,
          fontSize: 15,
          color: colors.ink,
          marginBottom: space.md,
        }}
      />
      <Chips options={[ALL, ...barnsOf(db), VET]} value={filter} onChange={setFilter} />
      <Small style={{ marginBottom: space.md }}>
        {horses.length} of {db.horses.length} {db.horses.length === 1 ? 'horse' : 'horses'}
      </Small>
      {horses.length === 0 && <Empty icon="search" text="No horses match." />}
      {horses.map((h) => (
        <HorseCard key={h.id} horse={h} db={db} showOwner />
      ))}
    </Screen>
  );
}
