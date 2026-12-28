import React from 'react';
import { router } from 'expo-router';
import { ListRow, Label } from './ui';

/** Things to do instead, shown while the blocker's turn-off wait runs and after it closes a page. */
export function Suggestions({ title = 'Do something good with this time' }: { title?: string }) {
  return (
    <>
      <Label>{title}</Label>
      <ListRow icon="game" title="Play a game" sub="Run, jump, stack blocks or talk to Sabr" onPress={() => router.push({ pathname: '/help', params: { start: 'game' } })} />
      <ListRow icon="star" title="Read a story" sub="Prophets and companions who stayed strong" onPress={() => router.push('/stories')} />
      <ListRow icon="book" title="Read the Qur’an" sub="Pick up where you left off" onPress={() => router.push('/quran')} />
      <ListRow icon="beads" title="Breathe or make dhikr" sub="Two calm minutes" onPress={() => router.push('/help')} />
      <ListRow icon="play" title="Islamic videos" sub="Coming soon" chevron={false} />
    </>
  );
}
