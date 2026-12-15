import React, { useEffect, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { Button, Heading, Row, Select, Small, styles } from '@/components/ui';
import { useStore } from '@/data/store';
import { barnsOf, horseBarn } from '@/data/util';
import { space } from '@/theme';

const NONE = 'None';

/**
 * Move a horse: choose its barn, stable and turnout field. Picking a stable another horse is in
 * swaps the two horses over.
 */
export function MoveHorse({ horseId, onClose }: { horseId?: string; onClose: () => void }) {
  const { db, mutate } = useStore();
  const horse = db.horses.find((h) => h.id === horseId);
  const [barn, setBarn] = useState<string | undefined>();
  const [stableId, setStableId] = useState<string | undefined>();
  const [paddockId, setPaddockId] = useState<string | undefined>();

  useEffect(() => {
    if (!horse) return;
    setBarn(horseBarn(db, horse));
    setStableId(horse.stableId);
    setPaddockId(horse.paddockId);
    // Only when a different horse is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [horseId]);

  if (!horse) return null;

  const stables = db.stables.filter((s) => !barn || s.block === barn);
  const occupant = (id: string) => db.horses.find((h) => h.id !== horse.id && h.stableId === id);
  const stableLabel = (id: string) => {
    const s = db.stables.find((x) => x.id === id);
    const o = occupant(id);
    return o ? `${s?.name} (swap with ${o.name})` : (s?.name ?? '');
  };
  const swapWith = stableId ? occupant(stableId) : undefined;

  const save = () => {
    mutate((d) => {
      const h = d.horses.find((x) => x.id === horse.id);
      if (!h) return;
      const other = stableId ? d.horses.find((x) => x.id !== h.id && x.stableId === stableId) : undefined;
      if (other) {
        // Swap: the other horse takes this horse's old stable (and barn).
        other.stableId = h.stableId;
        other.barn = h.stableId ? d.stables.find((s) => s.id === h.stableId)?.block : h.barn;
      }
      h.stableId = stableId;
      h.barn = stableId ? d.stables.find((s) => s.id === stableId)?.block : barn;
      h.paddockId = paddockId;
    });
    onClose();
  };

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: 'rgba(27,53,38,0.45)',
          alignItems: 'center',
          justifyContent: 'center',
          padding: space.xl,
        }}
      >
        <Pressable style={[styles.card, { width: '100%', maxWidth: 400, padding: space.xl }]}>
          <Heading>Move {horse.name}</Heading>
          <View style={{ height: space.md }} />
          <Select
            label="Barn"
            options={[NONE, ...barnsOf(db)]}
            value={barn ?? NONE}
            onChange={(b) => {
              const next = b === NONE ? undefined : b;
              setBarn(next);
              const s = db.stables.find((x) => x.id === stableId);
              if (s && s.block !== next) setStableId(undefined);
            }}
          />
          <Select
            label="Stable"
            options={[NONE, ...stables.map((s) => stableLabel(s.id))]}
            value={stableId ? stableLabel(stableId) : NONE}
            onChange={(label) => {
              const s = stables.find((x) => stableLabel(x.id) === label);
              setStableId(s?.id);
              if (s) setBarn(s.block);
            }}
          />
          <Select
            label="Turnout field"
            options={[NONE, ...db.paddocks.map((p) => p.name)]}
            value={db.paddocks.find((p) => p.id === paddockId)?.name ?? NONE}
            onChange={(name) => setPaddockId(db.paddocks.find((p) => p.name === name)?.id)}
          />
          {swapWith && (
            <Small style={{ marginBottom: space.md }}>
              {swapWith.name} will move to {horse.name}'s current stable
              {horse.stableId ? ` (${db.stables.find((s) => s.id === horse.stableId)?.name})` : ' (none)'}.
            </Small>
          )}
          <Row style={{ justifyContent: 'flex-end' }}>
            <Button small variant="secondary" label="Cancel" onPress={onClose} />
            <Button small icon="check" label={swapWith ? 'Swap' : 'Move'} onPress={save} />
          </Row>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
