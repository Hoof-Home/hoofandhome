import { Stack } from 'expo-router';
import React from 'react';

import { only } from '@/components/guards';
import { LessonPrice, LiveryPrices, ServicePrices } from '@/components/PriceList';
import { Icon, Row, Screen, Small } from '@/components/ui';
import { on } from '@/data/features';
import { useStore } from '@/data/store';
import { colors, space } from '@/theme';

/**
 * The yard's price list. Livery prices go with each horse's livery type; everything else is an item
 * with a category. Invoices add these with one tap, and requestable items appear for owners to ask for.
 */
function Pricing() {
  const { db } = useStore();
  return (
    <>
      <Stack.Screen options={{ title: 'Pricing' }} />
      <Screen>
        <Small style={{ marginBottom: space.lg }}>
          Set your prices once. They fill in invoices with one tap, and the items marked “owners can request” appear when a horse
          owner requests a service. Changes save as you type.
        </Small>

        <LiveryPrices />

        {on(db, 'lessons') && <LessonPrice />}

        <ServicePrices />
        <Row style={{ justifyContent: 'center' }} gap={6}>
          <Icon name="info" size={14} color={colors.faint} />
          <Small>Prices on invoices you've already sent don't change.</Small>
        </Row>
      </Screen>
    </>
  );
}

export default only(['yard'], Pricing);
