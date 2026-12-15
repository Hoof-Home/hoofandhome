import { useFocusEffect } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, type ScrollViewInstance, Text, TextInput, View } from 'react-native';

import { useMe, useStore } from '@/data/store';
import type { Thread } from '@/data/types';
import { formatTime, uid } from '@/data/util';
import { colors, fonts, radius, space } from '@/theme';

import { IconButton, Pill, Small } from './ui';

/** One conversation between the yard and a horse owner. */
export function ThreadView({ ownerId }: { ownerId: string }) {
  const { db, mutate } = useStore();
  const me = useMe();
  const [text, setText] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);
  const thread = db.threads.find((t) => t.ownerId === ownerId);
  const viewer = me.role === 'yard' ? 'lastReadByYard' : 'lastReadByOwner';

  const markRead = useCallback(() => {
    mutate((d) => {
      const t = d.threads.find((x) => x.ownerId === ownerId);
      if (t) t[viewer] = new Date().toISOString();
    });
  }, [mutate, ownerId, viewer]);

  useFocusEffect(markRead);

  const send = () => {
    const body = text.trim();
    if (!body) return;
    const now = new Date().toISOString();
    mutate((d) => {
      let t = d.threads.find((x) => x.ownerId === ownerId);
      if (!t) {
        t = { id: uid('th'), ownerId, messages: [], lastReadByOwner: now, lastReadByYard: now } as Thread;
        d.threads.push(t);
      }
      t.messages.push({ id: uid('m'), fromId: me.id, body, at: now });
      t[viewer] = now;
    });
    setText('');
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
  };

  const messages = thread?.messages ?? [];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: space.lg, gap: space.sm, maxWidth: 760, width: '100%', alignSelf: 'center' }}
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
      >
        {messages.length === 0 && (
          <Small style={{ textAlign: 'center', marginTop: space.xl }}>
            {me.role === 'yard'
              ? 'Start the conversation.'
              : 'Send the yard team a message — feed changes, rug requests, anything.'}
          </Small>
        )}
        {messages.map((m) => {
          const mine = m.fromId === me.id;
          const author = db.users.find((u) => u.id === m.fromId);
          return (
            <View key={m.id} style={{ alignItems: mine ? 'flex-end' : 'flex-start' }}>
              <View
                style={{
                  maxWidth: '82%',
                  backgroundColor: mine ? colors.forest : colors.paper,
                  borderColor: colors.stone,
                  borderWidth: mine ? 0 : 0.5,
                  borderRadius: radius.md,
                  borderBottomRightRadius: mine ? 4 : radius.md,
                  borderBottomLeftRadius: mine ? radius.md : 4,
                  paddingVertical: 10,
                  paddingHorizontal: 14,
                }}
              >
                {m.broadcast && (
                  <View style={{ marginBottom: 6 }}>
                    <Pill tone={mine ? 'moss' : 'saddle'} icon="radio" label="To all liveries" />
                  </View>
                )}
                <Text style={{ fontFamily: fonts.sans, fontSize: 15, lineHeight: 21, color: mine ? colors.cream : colors.ink }}>
                  {m.body}
                </Text>
              </View>
              <Small style={{ marginTop: 3, fontSize: 11 }}>
                {mine ? 'You' : author?.name.split(' ')[0]} · {formatTime(m.at)}
              </Small>
            </View>
          );
        })}
      </ScrollView>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: space.sm,
          padding: space.md,
          borderTopWidth: 0.5,
          borderTopColor: colors.stone,
          backgroundColor: colors.paper,
        }}
      >
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Write a message…"
          placeholderTextColor={colors.faint}
          multiline
          onSubmitEditing={send}
          style={{
            flex: 1,
            fontFamily: fonts.sans,
            fontSize: 15,
            color: colors.ink,
            backgroundColor: colors.linen,
            borderRadius: radius.lg,
            paddingHorizontal: space.lg,
            paddingVertical: 10,
            maxHeight: 120,
          }}
        />
        <IconButton name="send" onPress={send} />
      </View>
    </KeyboardAvoidingView>
  );
}
