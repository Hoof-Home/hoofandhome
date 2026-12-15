import { Redirect, router } from 'expo-router';
import { Image, ImageBackground, Text } from 'react-native';

import { Body, Card, Eyebrow, Heading, ListItem, PersonAvatar, Screen, Small, Spacer } from '@/components/ui';
import { useStore } from '@/data/store';
import type { Role } from '@/data/types';
import { homeFor } from '@/data/util';
import { colors, fonts, space } from '@/theme';

export default function Welcome() {
  const { db, me, signIn } = useStore();
  if (me) return <Redirect href={homeFor(me.role)} />;

  const yardUser = db.users.find((u) => u.role === 'yard');
  const owners = db.users.filter((u) => u.role === 'owner');
  const staff = db.users.filter((u) => u.role === 'staff');

  const go = (id: string, role: Role) => {
    signIn(id);
    router.replace(homeFor(role));
  };

  return (
    <Screen edges={['top']}>
      <ImageBackground
        source={require('../../assets/arch-pattern.png')}
        resizeMode="cover"
        imageStyle={{ opacity: 0.09 }}
        style={{
          backgroundColor: colors.forest,
          borderRadius: 24,
          overflow: 'hidden',
          paddingVertical: space.xxl + 12,
          paddingHorizontal: space.lg,
          alignItems: 'center',
        }}
      >
        <Image
          source={require('../../assets/logo-cream.png')}
          style={{ width: 240, height: 240 * (429 / 900) }}
          resizeMode="contain"
          accessibilityLabel="Hoof & Home"
        />
        <Spacer h={space.lg} />
        <Text style={{ fontFamily: fonts.sansMedium, fontSize: 9, letterSpacing: 2.2, color: colors.cream, textAlign: 'center' }}>
          HORSE MANAGEMENT | PEOPLE | YARDS
        </Text>
      </ImageBackground>
      <Spacer h={space.xl} />

      <Card tone="moss">
        <Eyebrow>Demo</Eyebrow>
        <Spacer h={6} />
        <Body>
          Try the app as the yard owner, a member of staff, or one of the liveries at {db.yard.name}. Changes are saved on this
          device.
        </Body>
      </Card>
      <Spacer h={space.xl} />

      <Heading>I run the yard</Heading>
      <Spacer h={space.sm} />
      {yardUser && (
        <Card style={{ paddingVertical: 0 }}>
          <ListItem
            last
            title={yardUser.name}
            subtitle={`Yard owner · ${db.yard.name}`}
            left={<PersonAvatar name={yardUser.name} />}
            onPress={() => go(yardUser.id, 'yard')}
          />
        </Card>
      )}
      {staff.length > 0 && (
        <>
          <Spacer h={space.xl} />
          <Heading>I work at the yard</Heading>
          <Spacer h={space.sm} />
          <Card style={{ paddingVertical: 0 }}>
            {staff.map((s, i) => (
              <ListItem
                key={s.id}
                last={i === staff.length - 1}
                title={s.name}
                subtitle="Yard staff · horse care, no passports, vaccinations or billing"
                left={<PersonAvatar name={s.name} />}
                onPress={() => go(s.id, 'staff')}
              />
            ))}
          </Card>
        </>
      )}
      <Spacer h={space.xl} />

      <Heading>I keep a horse here</Heading>
      <Spacer h={space.sm} />
      <Card style={{ paddingVertical: 0 }}>
        {owners.map((o, i) => {
          const horses = db.horses.filter((h) => h.ownerId === o.id).map((h) => h.name);
          return (
            <ListItem
              key={o.id}
              last={i === owners.length - 1}
              title={o.name}
              subtitle={horses.join(' & ') || 'No horses yet'}
              left={<PersonAvatar name={o.name} />}
              onPress={() => go(o.id, 'owner')}
            />
          );
        })}
      </Card>
      <Spacer h={space.lg} />
      <Small style={{ textAlign: 'center' }}>Real sign-in arrives when the app is connected to a server.</Small>
    </Screen>
  );
}
