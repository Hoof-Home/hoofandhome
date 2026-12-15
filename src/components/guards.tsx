import { Redirect } from 'expo-router';
import React from 'react';

import { useMe } from '@/data/store';
import type { Role } from '@/data/types';
import { homeFor } from '@/data/util';

/** Wraps a screen so only these roles can open it; anyone else goes back to their home screen. */
export function only(roles: Role[], Screen: React.ComponentType) {
  function Guarded() {
    const me = useMe();
    if (!roles.includes(me.role)) return <Redirect href={homeFor(me.role)} />;
    return <Screen />;
  }
  Guarded.displayName = `Only(${roles.join(',')})`;
  return Guarded;
}
