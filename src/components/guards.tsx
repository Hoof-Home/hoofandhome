import { Redirect } from 'expo-router';
import React from 'react';

import { type FeatureKey, on } from '@/data/features';
import { useMe, useStore } from '@/data/store';
import type { Role } from '@/data/types';
import { homeFor } from '@/data/util';

/** Wraps a screen so only these roles can open it, and only while its feature is on; anyone else goes home. */
export function only(roles: Role[], Screen: React.ComponentType, feature?: FeatureKey) {
  function Guarded() {
    const me = useMe();
    const { db } = useStore();
    if (!roles.includes(me.role) || (feature && !on(db, feature))) return <Redirect href={homeFor(me.role)} />;
    return <Screen />;
  }
  Guarded.displayName = `Only(${roles.join(',')})`;
  return Guarded;
}
