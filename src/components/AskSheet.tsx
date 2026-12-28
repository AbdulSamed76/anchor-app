import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { Btn } from './ui';
import { Icon } from './Icon';
import { F, useTheme } from '../lib/theme';
import { useDeedToggle, type DeedList } from './useDeedToggle';

export type Ask = { list: DeedList; k: string; title: string };

/**
 * The same question the notifications ask ("Were you able to fast today?"), inside the app: Yes records it (and
 * fills the star), "Not yet" closes. If it is already done, it can be taken back.
 */
export function AskSheet({ ask, onClose }: { ask: Ask | null; onClose: () => void }) {
  const { c } = useTheme();
  const { isOn, mark, unmark } = useDeedToggle();
  const done = !!ask && isOn(ask.list, ask.k);
  return (
    <Modal visible={!!ask} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(2,47,9,0.45)', justifyContent: 'center', padding: 24 }}>
        <Pressable style={{ backgroundColor: c.card, borderRadius: 26, padding: 22, gap: 14, width: '100%', maxWidth: 420, alignSelf: 'center' }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: '#DCEFE3', alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }}>
            <Icon name={done ? 'check' : ask?.list === 'p' ? 'mosque' : 'star'} color="#0F4D2E" size={26} sw={done ? 3 : 2} />
          </View>
          <Text style={{ fontFamily: F.bold, fontSize: 21, color: c.ink, textAlign: 'center' }}>{done ? 'Done today, alhamdulillah' : ask?.title}</Text>
          <Text style={{ fontFamily: F.regular, fontSize: 14.5, lineHeight: 20, color: c.mute, textAlign: 'center' }}>
            {done ? 'May Allah accept it from you. If you marked it by mistake, you can take it back.' : 'Be honest with yourself: only Allah sees this. Yes fills in today on your star.'}
          </Text>
          {done ? (
            <>
              <Btn title="Close" onPress={onClose} />
              <Btn kind="soft" title="Mark as not done" onPress={() => { if (ask) unmark(ask.list, ask.k); onClose(); }} />
            </>
          ) : (
            <>
              <Btn title="Yes, alhamdulillah" onPress={() => { if (ask) mark(ask.list, ask.k); onClose(); }} />
              <Btn kind="soft" title="Not yet" onPress={onClose} />
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
