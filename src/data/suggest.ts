// Ayahs suggested on the Qur'an page for the situation the reader is in.
// Only references live here: the Arabic and the translation are always read from quran.json.
// Each reference was checked against quran.json's Pickthall text before it was added.
// The notes are our own one-line reasons for picking the ayah, not translations.

export type Situation = 'urge' | 'slip' | 'low' | 'weak';

export const SITUATIONS: { id: Situation; label: string; title: string; refs: [string, string][] }[] = [
  {
    id: 'urge', label: 'An urge right now', title: 'For the moment of temptation',
    refs: [
      ['7:201', 'When Shaytan touches the God-fearing, they remember Allah and see clearly'],
      ['12:33', 'Yusuf chose prison over sin, and asked Allah to turn the plot away'],
      ['24:30', 'Lower the gaze and guard yourself: it is purer for you'],
      ['17:32', 'A warning: do not even come near zina'],
      ['29:45', 'Prayer keeps you away from what is shameful'],
    ],
  },
  {
    id: 'slip', label: 'I slipped', title: 'For after a slip: the door is open',
    refs: [
      ['39:53', 'Do not despair of Allah’s mercy. He forgives all sins'],
      ['3:135', 'Those who remember Allah after a wrong and seek forgiveness'],
      ['4:110', 'Whoever wrongs himself and then asks forgiveness finds Allah forgiving'],
      ['25:70', 'For the one who repents, bad deeds are changed into good ones'],
      ['11:114', 'Good deeds take away bad deeds'],
      ['66:8', 'Turn to Allah with sincere repentance'],
    ],
  },
  {
    id: 'low', label: 'Feeling low', title: 'For a heavy heart',
    refs: [
      ['13:28', 'Hearts find rest in the remembrance of Allah'],
      ['94:5', 'With hardship comes ease'],
      ['94:6', 'And again: with hardship comes ease'],
      ['3:139', 'Do not lose heart and do not grieve'],
      ['9:40', '“Do not grieve, Allah is with us”'],
      ['12:87', 'Never despair of the mercy of Allah'],
    ],
  },
  {
    id: 'weak', label: 'I feel weak', title: 'When you feel too weak to keep going',
    refs: [
      ['4:28', 'Allah wants to lighten your burden: you were created weak'],
      ['2:286', 'Allah does not burden a soul beyond what it can bear'],
      ['2:153', 'Seek help through patience and prayer'],
      ['2:186', 'Allah is near and answers the one who calls'],
      ['20:82', 'Allah forgives the one who repents and keeps going'],
    ],
  },
];
