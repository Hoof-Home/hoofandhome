import { Stack, router } from 'expo-router';
import React, { useState } from 'react';

import { Button, Field, Screen, Section, Small, Spacer, confirm } from '@/components/ui';
import { useMe, useStore } from '@/data/store';
import { goBack } from '@/data/nav';
import { space } from '@/theme';

export default function Profile() {
  const { mutate, signOut, resetDemo } = useStore();
  const me = useMe();
  const [form, setForm] = useState({
    name: me.name,
    email: me.email,
    phone: me.phone,
    emergencyContact: me.emergencyContact ?? '',
  });
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const save = () => {
    mutate((d) => {
      const u = d.users.find((x) => x.id === me.id);
      if (u) Object.assign(u, form);
    });
    goBack();
  };

  return (
    <>
      <Stack.Screen options={{ title: 'My profile' }} />
      <Screen>
        <Section title="About you">
          <Field label="Name" value={form.name} onChangeText={set('name')} />
          <Field
            label="Email"
            keyboardType="email-address"
            autoCapitalize="none"
            value={form.email}
            onChangeText={set('email')}
          />
          <Field label="Mobile" keyboardType="phone-pad" value={form.phone} onChangeText={set('phone')} />
          {me.role === 'owner' && (
            <Field
              label="Emergency contact"
              value={form.emergencyContact}
              onChangeText={set('emergencyContact')}
              hint="Who the yard should call if they can't reach you."
            />
          )}
        </Section>
        <Button label="Save" onPress={save} />
        <Spacer h={space.xl} />
        {me.role === 'yard' && (
          <>
            <Button variant="secondary" icon="settings" label="Yard settings" onPress={() => router.push('/yard-settings')} />
            <Spacer h={space.md} />
            <Button
              variant="secondary"
              icon="users"
              label="Users & access"
              onPress={() => router.push('/yard-settings?tab=Users')}
            />
            <Spacer h={space.md} />
            <Button variant="secondary" icon="bar-chart-2" label="Usage reports" onPress={() => router.push('/reports')} />
            <Spacer h={space.md} />
            <Button variant="secondary" icon="tag" label="Pricing" onPress={() => router.push('/pricing')} />
            <Spacer h={space.md} />
            <Button variant="secondary" icon="sliders" label="Features" onPress={() => router.push('/features')} />
            <Spacer h={space.md} />
          </>
        )}
        <Button
          variant="secondary"
          icon="log-out"
          label="Switch account"
          onPress={() => {
            signOut();
            router.replace('/');
          }}
        />
        <Spacer h={space.md} />
        <Button
          variant="danger"
          label="Reset demo data"
          onPress={() =>
            confirm(
              'Reset every change back to the sample yard?',
              () => {
                resetDemo();
                goBack();
              },
              'Reset',
            )
          }
        />
        <Spacer h={space.sm} />
        <Small style={{ textAlign: 'center' }}>Demo mode — data is saved on this device only.</Small>
      </Screen>
    </>
  );
}
