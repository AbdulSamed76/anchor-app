// Real books by Islamic scholars, shown on the Stories page.
// Their English translations are under copyright, so the app describes each book in its own words
// and links to the publisher or to free, legal ways to read or hear it (library lending, IslamHouse, lectures).
// Facts and links were checked by web search in December 2026.

export type Book = {
  id: string;
  title: string;
  ar: string;
  author: string;
  died: string;
  edition: string;
  about: string;
  why: string;
  /** A caution about the book's sources, shown on screen. */
  note?: string;
  /** Hidden for under-13s (topics of sexual desire). */
  adult?: boolean;
  cover: [string, string];
  links: { label: string; url: string; free?: boolean }[];
};

export const BOOKS: Book[] = [
  {
    id: 'ibn-kathir-prophets',
    title: 'Stories of the Prophets',
    ar: 'قصص الأنبياء',
    author: 'Imam Ibn Kathir',
    died: 'd. 774 AH / 1373 CE',
    edition: 'English: tr. Rashad Ahmad Azami, Darussalam',
    about: 'The classic retelling of the lives of the prophets, from Adam to ‘Isa (Jesus), by the great scholar of tafsir. Each life is told from the Qur’an and the hadith.',
    why: 'Yusuf, Adam, Yunus, Musa: every prophet faced hardship, temptation or loss and turned back to Allah. Read one prophet a night instead of scrolling.',
    note: 'Ibn Kathir collected many reports and often says himself when one is weak or comes from earlier scriptures (Isra’iliyyat). Trust what is in the Qur’an and authentic hadith first.',
    cover: ['#1E7A4C', '#0F4D2E'],
    links: [
      { label: 'Get the book (Darussalam)', url: 'https://dar-us-salam.com/english/stories-history/075-stories-of-the-prophets.html' },
      { label: 'Borrow free with a library card (Hoopla)', url: 'https://www.hoopladigital.com/ebook/the-stories-of-the-prophets-by-ibn-kathir-ibn-kathir/17254793', free: true },
    ],
  },
  {
    id: 'nadwi-prophets',
    title: 'Stories of the Prophets (for young readers)',
    ar: 'قصص النبيين',
    author: 'Shaykh Abul Hasan Ali Nadwi',
    died: 'd. 1999',
    edition: 'English: UK Islamic Academy (ISBN 1872531091)',
    about: 'Written in simple, lively language for children and teenagers by one of the great scholars of India. The first part paints the lives of fourteen prophets mentioned in the Qur’an.',
    why: 'Short, warm chapters that are easy to finish in one sitting. A good first book for younger members.',
    cover: ['#2E8B57', '#1C6B40'],
    links: [
      { label: 'Get the book', url: 'https://islamicbookstore.com/b6967.html' },
    ],
  },
  {
    id: 'sealed-nectar',
    title: 'The Sealed Nectar',
    ar: 'الرحيق المختوم',
    author: 'Shaykh Safiur-Rahman al-Mubarakpuri',
    died: 'd. 2006',
    edition: 'English: Darussalam',
    about: 'The life of the Prophet Muhammad ﷺ from before his birth to his death. It won first prize in the Muslim World League’s worldwide competition for a biography of the Prophet ﷺ in 1979.',
    why: 'See how the Prophet ﷺ met insults, loss and hard years with patience and trust in Allah. Love for him grows the more you know him.',
    cover: ['#0F4D2E', '#08391F'],
    links: [
      { label: 'Borrow free (Open Library)', url: 'https://openlibrary.org/works/OL17078904W', free: true },
      { label: 'Borrow free with a library card (OverDrive / Libby)', url: 'https://www.overdrive.com/media/3044540/the-sealed-nectar', free: true },
    ],
  },
  {
    id: 'disease-cure',
    title: 'The Disease and the Cure',
    ar: 'الداء والدواء',
    author: 'Imam Ibn al-Qayyim al-Jawziyyah',
    died: 'd. 751 AH / 1350 CE',
    edition: 'English: Darussalam',
    about: 'Written as an answer to a man who asked for the cure of a sin he could not escape. Ibn al-Qayyim explains how sins harm the heart and a person’s life, how a glance grows into a thought and then a desire, and how du’a, repentance and love of Allah heal.',
    why: 'It speaks directly to the struggle Anchor is built for: how to break free from a sin you keep returning to.',
    cover: ['#3FA56B', '#2A8050'],
    links: [
      { label: 'Get the book (Darussalam)', url: 'https://dar-us-salam.com/english/muslim-character/rh06-the-disease-the-cure.html' },
      { label: 'Free lecture series on the book (Muslim Central)', url: 'https://muslimcentral.com/kamil-ahmad-al-da-wal-dawa-the-disease-the-cure-by-ibn-al-qayyim', free: true },
    ],
  },
  {
    id: 'ghazali-desires',
    title: 'On Disciplining the Soul & On Breaking the Two Desires',
    ar: 'كسر الشهوتين',
    author: 'Imam al-Ghazali',
    died: 'd. 505 AH / 1111 CE',
    edition: 'English: tr. T. J. Winter, Islamic Texts Society',
    about: 'Books 22 and 23 of his Revival of the Religious Sciences (Ihya’ ‘Ulum al-Din): how good character is trained, and how to master the two strongest desires, of the stomach and of the private parts, by keeping to the middle way.',
    why: 'A wise, practical guide to taming desire from one of Islam’s greatest scholars of the heart.',
    adult: true,
    cover: ['#235133', '#0F3A22'],
    links: [
      { label: 'Get the book', url: 'https://www.abebooks.co.uk/9780946621439/Al-Ghazali-Disciplining-Soul-Breaking-Two-0946621438/plp' },
    ],
  },
  {
    id: 'diseases-hearts',
    title: 'Diseases of the Hearts & Their Cures',
    ar: 'أمراض القلوب وشفاؤها',
    author: 'Shaykh al-Islam Ibn Taymiyyah',
    died: 'd. 728 AH / 1328 CE',
    edition: 'English: free on IslamHouse',
    about: 'A short treatise on the sicknesses of the heart, such as envy and unlawful desire, and how the Qur’an and turning to Allah heal them.',
    why: 'Short enough to read in a few evenings, and free to download legally.',
    cover: ['#1E7A4C', '#125C37'],
    links: [
      { label: 'Read free (IslamHouse)', url: 'https://islamhouse.com/250901', free: true },
    ],
  },
];
