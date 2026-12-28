import React from 'react';
import { Label, Steps } from './ui';

/** Phone settings that block a lot even without Anchor's own blocker (web, Expo Go, or before set-up). */
export function PhoneSteps() {
  return (
    <>
      <Label>Block adult sites on the whole phone</Label>
      <Steps items={[
        'Open Settings › Connections › More connection settings › Private DNS (on other phones: Network & internet › Private DNS).',
        'Choose “Private DNS provider hostname”.',
        'Type family.cloudflare-dns.com and save.',
      ]} />
      <Label>In X</Label>
      <Steps items={['Settings and privacy › Privacy and safety › Content you see.', 'Switch off “Display media that may contain sensitive content”.']} />
      <Label>In Telegram</Label>
      <Steps items={['Settings › Privacy and Security.', 'Make sure sensitive content is filtered (“Disable filtering” or “Show sensitive content” is off).']} />
    </>
  );
}
