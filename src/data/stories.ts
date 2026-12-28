// Qur'an stories: paraphrased narratives with references. Pages: [scene, options, text].
export type StoryPage = [string, Record<string, number>, string];
export type Story = { id: string; t: string; sub: string; sc: string; adult?: boolean; pages: StoryPage[]; lesson: string; key: string };
export const STORIES: Story[] = [
 {id:'yusuf',t:'Yusuf and the closed doors',sub:'He ran from temptation',sc:'palace',pages:[
   ['palace',{doors:0},'Yusuf grew up in the house of a powerful man in Egypt. Allah gave him beauty, wisdom and good character. (Yusuf 12:21–22)'],
   ['palace',{doors:1},'The wife of the man of the house wanted him. She closed the doors and said, “Come!” He said, “I seek refuge in Allah!” (12:23)'],
   ['palace',{doors:2},'Yusuf ran to the door. She tore his shirt from behind as he ran. The torn shirt later showed everyone that he was innocent. (12:25–28)'],
   ['prison',{},'The pressure did not stop. Yusuf prayed: “My Lord, prison is dearer to me than what they invite me to.” Allah answered him and turned their plot away. (12:33–34)'],
   ['palace',{doors:3,day:1},'Years later Allah made Yusuf trusted over the stores of all Egypt. The one who chose Allah over his desire was raised high. (12:54–56)']],
  lesson:'Running away is not weakness. Yusuf did not stay to argue with his desire. He ran to the door. Your door is closing the app, leaving the room, or tapping “I need help now”.',key:'12:33'},
 {id:'adam',t:'Adam’s slip and the first repentance',sub:'The first human mistake',sc:'garden',pages:[
   ['garden',{},'Allah placed Adam and his wife in the Garden and gave them everything, except one tree. (Al-A’raf 7:19)'],
   ['garden',{dusk:1},'Shaytan whispered to them and swore he was a sincere adviser. They ate from the tree. (7:20–22)'],
   ['garden',{dusk:2},'They did not blame anyone. They said: “Our Lord, we have wronged ourselves. If You do not forgive us and have mercy on us, we will be among the losers.” (7:23)'],
   ['crescent',{},'Adam received words from his Lord, and Allah accepted his repentance. He is the Accepting of repentance, the Merciful. (Al-Baqarah 2:37)']],
  lesson:'The very first human slip ended with the very first repentance. Slipping is human. Returning is what makes you a believer.',key:'7:23'},
 {id:'yunus',t:'Yunus in three darknesses',sub:'A du’a from the bottom of the sea',sc:'whale',pages:[
   ['sea',{storm:1},'The prophet Yunus left his people in anger before Allah allowed him. He boarded a ship, and the sea became stormy. (As-Saffat 37:139–141)'],
   ['whale',{},'He was thrown into the sea and a huge fish swallowed him. He was in the darkness of the night, the darkness of the sea, and the darkness inside the fish. (37:142)'],
   ['whale',{glow:1},'From there he called out: “There is no god but You. Glory be to You. I was among the wrongdoers.” (Al-Anbiya 21:87)'],
   ['shore',{},'Allah answered him and saved him from his distress. “And thus do We save the believers.” (21:88)']],
  lesson:'No darkness is too deep for Allah to hear you. When you feel trapped by your own mistakes, say the du’a of Yunus.',key:'21:87'},
 {id:'musa',t:'Musa and the sea',sub:'When there seems no way out',sc:'sea',pages:[
   ['sea',{dust:1},'Musa led the Children of Israel out of Egypt at night. At sunrise, Pharaoh’s army was behind them and the sea was in front of them. (Ash-Shu’ara 26:60–61)'],
   ['sea',{dust:1},'The people cried, “We will surely be caught!” Musa said: “No! My Lord is with me. He will guide me.” (26:61–62)'],
   ['split',{},'Allah told him to strike the sea with his staff. It split, and each part was like a great mountain. (26:63)'],
   ['split',{calm:1},'Musa and all who were with him crossed safely. (26:65–66)']],
  lesson:'Sometimes a habit feels like a sea in front of you with no way through. Trust Allah and take the step. He opens roads you cannot see.',key:'26:62'},
 {id:'ibrahim',t:'Ibrahim and the fire',sub:'Cool and peaceful',sc:'fire',pages:[
   ['fire',{},'Ibrahim told his people to stop worshipping idols. They were furious and built a huge fire to throw him in. (Al-Anbiya 21:68)'],
   ['fire',{cool:1},'Allah said: “O fire, be coolness and peace for Ibrahim.” (21:69)'],
   ['fire',{cool:2},'They wanted to harm him, but Allah made them the losers. (21:70)']],
  lesson:'Standing firm when everyone around you goes the other way feels like walking into fire. With Allah, that fire becomes coolness and peace.',key:'21:69'},
 {id:'cave',t:'The young men of the cave',sub:'Young and firm in a corrupt world',sc:'cave',pages:[
   ['city',{town:1},'In a town where people worshipped other than Allah, a group of young men believed in their Lord, and Allah increased them in guidance. (Al-Kahf 18:13)'],
   ['cave',{},'They left their people’s ways and took shelter in a cave, praying: “Our Lord, grant us mercy from Yourself.” (18:10, 18:16)'],
   ['cave',{stars:1},'Allah made them sleep in the cave for 309 years, with their dog stretched at the entrance. (18:18, 18:25)'],
   ['crescent',{},'They woke to a world that had changed. Their story became a sign for all who came after. (18:19–21)']],
  lesson:'You can be young and still stay firm when everyone around you does wrong. Allah protects the youth who protect their faith.',key:'18:13'},
 {id:'lut',t:'The people of Lut',sub:'A warning, and an open door',sc:'city',adult:true,pages:[
   ['city',{town:1},'The prophet Lut warned his people about an indecent act that no nation had done before them. (Al-A’raf 7:80–81)'],
   ['city',{town:1,dusk:1},'Instead of listening, they mocked him and wanted to drive him out of their town. (7:82)'],
   ['city',{night:1},'Angels came to Lut and told him to leave by night with his family. “Is not the morning near?” (Hud 11:81)'],
   ['ruin',{},'At dawn, the town was turned upside down. (11:82)']],
  lesson:'Allah sent them warning after warning over many years. That these warnings are reaching you now means your door is still open. Walk through it today.',key:'11:81'}
];
