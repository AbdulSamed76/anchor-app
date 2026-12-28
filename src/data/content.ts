// Content ported from the Anchor prototype. Hadith: sahih or hasan only, each checked on sunnah.com.
// Qur'an verses are referenced as "surah:ayah" and read from quran.json (Uthmani text + Pickthall 1930).

export type Hadith = { t: string; src: string; nar: string; g: string };
export const HADITH: Hadith[] = [
 {t:'Whoever guarantees to guard what is between his jaws (his tongue) and what is between his legs (his private parts), the Prophet \uFDFA guaranteed him Paradise.',src:'Sahih al-Bukhari 6474',nar:'Sahl ibn Sa\u2019d',g:'Sahih'},
 {t:'Among the seven whom Allah will shade on the Day when there is no shade but His: a young person who grew up worshipping Allah, and a man invited to sin by a woman of status and beauty who says, \u201cI fear Allah.\u201d',src:'Sahih al-Bukhari 660',nar:'Abu Hurayrah',g:'Sahih'},
 {t:'The Fire is surrounded by desires, and Paradise is surrounded by things the soul dislikes.',src:'Sahih al-Bukhari 6487',nar:'Abu Hurayrah',g:'Sahih'},
 {t:'Whoever intends a bad deed and then does not do it, Allah records it with Him as a complete good deed.',src:'Sahih al-Bukhari 6491',nar:'Ibn \u2018Abbas',g:'Sahih'},
 {t:'A believer sees his sins as if he were sitting under a mountain he fears will fall on him, while a wicked person sees his sins like a fly that passes over his nose.',src:'Sahih al-Bukhari 6308',nar:'\u2018Abdullah ibn Mas\u2019ud',g:'Sahih'},
 {t:'Allah stretches out His hand at night to accept the repentance of those who sinned in the day, and in the day for those who sinned at night, until the sun rises from the west.',src:'Sahih Muslim 2759',nar:'Abu Musa al-Ash\u2019ari',g:'Sahih'},
 {t:'If you did not sin, Allah would replace you with a people who sin, then seek Allah\u2019s forgiveness, and He would forgive them.',src:'Sahih Muslim 2749',nar:'Abu Hurayrah',g:'Sahih'},
 {t:'The Prophet \uFDFA said that he asked Allah for forgiveness a hundred times every day.',src:'Sahih Muslim 2702',nar:'Al-Agharr al-Muzani',g:'Sahih'},
 {t:'Allah says: I am as My servant expects Me to be. If he comes closer to Me by a hand\u2019s span, I come closer to him by an arm\u2019s length. If he comes to Me walking, I come to him running.',src:'Sahih al-Bukhari 7405',nar:'Abu Hurayrah',g:'Sahih'},
 {t:'The eyes commit zina by looking, the tongue by speaking, the soul by wishing and desiring, and the private parts either confirm it or deny it.',src:'Sahih al-Bukhari 6243',nar:'Abu Hurayrah',g:'Sahih'},
 {t:'Allah does not look at your bodies or your appearance, but He looks at your hearts and your deeds.',src:'Sahih Muslim 2564',nar:'Abu Hurayrah',g:'Sahih'},
 {t:'Allah has forgiven my nation for the thoughts that pass through their hearts, as long as they do not act on them or speak them.',src:'Sahih al-Bukhari 5269',nar:'Abu Hurayrah',g:'Sahih'},
 {t:'O young people, whoever of you can afford to marry should marry, for it helps lower the gaze and guard chastity. Whoever cannot should fast, for fasting is a shield.',src:'Sahih al-Bukhari 5066',nar:'\u2018Abdullah ibn Mas\u2019ud',g:'Sahih'},
 {t:'All of my nation will be forgiven except those who expose their sins: a person sins at night, Allah covers it, and in the morning he tells people what he did.',src:'Sahih al-Bukhari 6069',nar:'Abu Hurayrah',g:'Sahih'},
 {t:'Allah accepts the repentance of His servant as long as the soul has not reached the throat (before the moment of death).',src:'Jami\u2019 at-Tirmidhi 3537',nar:'Ibn \u2018Umar',g:'Hasan'},
 {t:'Fear Allah wherever you are, follow a bad deed with a good deed and it will wipe it out, and treat people with good character.',src:'Jami\u2019 at-Tirmidhi 1987',nar:'Abu Dharr',g:'Hasan'},
 {t:'When a servant commits a sin, then purifies himself well, stands and prays two rak\u2019ahs and asks Allah for forgiveness, Allah forgives him.',src:'Sunan Abi Dawud 1521',nar:'Abu Bakr as-Siddiq',g:'Sahih (al-Albani)'},
 {t:'Whatever hardship, illness, worry, grief or distress afflicts a Muslim, even the prick of a thorn, Allah wipes away some of his sins because of it.',src:'Sahih al-Bukhari 5641',nar:'Abu Sa\u2019id al-Khudri and Abu Hurayrah',g:'Sahih'},{t:'How amazing is the affair of the believer: all of it is good. If something good happens he is thankful, and that is good for him. If hardship comes he is patient, and that is good for him.',src:'Sahih Muslim 2999',nar:'Suhayb',g:'Sahih'}
];
export const hadithBySrc = (src: string) => HADITH.find(h => h.src === src)!;

export const DAILY_AYAHS: string[] = ['39:53,39:54','15:49,15:50','11:114','4:17,4:18','25:70','23:99,23:100','3:135','40:3','66:8','99:7,99:8','79:40,79:41','17:32','96:14','63:11','4:110','13:6','3:139','24:24','94:5','2:186'];
export const CONSEQ: string[] = ['Fast one extra day this week','Give a set sadaqah','Keep the strictest blocker on for 14 days','Talk to a trusted adult or counsellor'];
export const KID_DEEDS = ['tawbah','istighfar','quran','family'] as const;
export const ADULT_DEEDS = ['tawbah','istighfar','sadaqah','quran','help'] as const;
export type DeedKey = 'tawbah' | 'istighfar' | 'sadaqah' | 'quran' | 'help' | 'family';
export type Deed = { t: string; ev: string; steps: string[]; enc: string; ay: string; counter?: boolean; read?: number[] };
export const DEED: Record<DeedKey, Deed> = {
 tawbah:{t:'Pray 2 rak’ah of tawbah',
  ev:'The Prophet ﷺ said that when a servant commits a sin, then purifies himself well, stands and prays two rak’ahs, then asks Allah for forgiveness, Allah forgives him. Then he recited Aal-Imran 3:135. (Abu Dawud 1521, graded sahih by al-Albani)',
  steps:['Make the intention in your heart: “I am praying to repent to Allah.”','Make wudu. If you need a ghusl, do the ghusl first.','Pray two rak’ah like any voluntary prayer: Al-Fatiha and any surah you know in each rak’ah.','After the salam, raise your hands. Admit the sin to Allah alone, in any language, and ask Him to forgive you.','Tawbah has three parts: stop the sin, feel real regret, and decide firmly not to go back.','Many scholars advise avoiding the times right at sunrise, at midday and at sunset for voluntary prayer.'],
  enc:'You did not lose Allah. You turned back to Him, and He loves those who turn back.',ay:'66:8'},
 istighfar:{t:'Say astaghfirullah 100 times',
  ev:'The Prophet ﷺ, who had no sins to fear, sought Allah’s forgiveness a hundred times a day. (Muslim 2702)',
  steps:['Sit somewhere quiet and calm your breathing.','Say “Astaghfirullah wa atubu ilayh” (I seek Allah’s forgiveness and turn to Him) 100 times. The counter below will help.','Then say Sayyid al-Istighfar, the master of seeking forgiveness (Bukhari 6306): “Allahumma anta Rabbi, la ilaha illa anta, khalaqtani wa ana ‘abduka, wa ana ‘ala ‘ahdika wa wa’dika mastata’tu. A’udhu bika min sharri ma sana’tu. Abu’u laka bi ni’matika ‘alayya, wa abu’u bi dhanbi, faghfir li, fa innahu la yaghfirudh-dhunuba illa ant.”','Its meaning: O Allah, You are my Lord, there is no god but You. You created me and I am Your servant, and I keep Your covenant as much as I can. I seek refuge in You from the evil I have done. I admit Your favours on me, and I admit my sin, so forgive me, for none forgives sins except You.'],
  enc:'Every “astaghfirullah” is a step back home. Say it with your heart, not just your tongue.',ay:'71:10',counter:true},
 sadaqah:{t:'Give a small sadaqah',
  ev:'The Prophet ﷺ said: charity puts out sin as water puts out fire. (Tirmidhi 2616, graded hasan sahih)',
  steps:['It does not need to be big. Even a few pesewas given sincerely count.','Give to someone in need, the mosque box, or buy food for someone.','Give secretly if you can. Hidden charity is among the most beloved to Allah.','No money? A smile, a kind word and removing harm from the road are also charity (Tirmidhi 1956).'],
  enc:'Let the good you do today be bigger than the mistake you made yesterday.',ay:'11:114'},
 quran:{t:'Read one page of Qur’an',
  ev:'The Prophet ﷺ said: whoever reads one letter of the Book of Allah gets a good deed, and each good deed is multiplied ten times. (Tirmidhi 2910, graded sahih)',
  steps:['If you need a ghusl, do it first. You can still read from a phone without touching a mushaf, but purity is best.','Read slowly. Read the meaning too, so the words reach your heart.','Start with the suggested passage: Surah Al-Furqan 25:68–71, about how Allah turns bad deeds into good ones for those who repent.'],
  enc:'The Qur’an is a cure for what is in the hearts (Yunus 10:57). Let it heal you today.',ay:'10:57',read:[25,68]},
 help:{t:'Help someone today',
  ev:'The Prophet ﷺ said: Allah helps His servant as long as the servant is helping his brother. (Muslim 2699)',
  steps:['Help your mother or father with a task without being asked.','Teach a classmate something you know.','Visit or call someone who is sick or lonely.','Carry something heavy for an older person.'],
  enc:'When you are busy doing good, there is less room for the bad.',ay:'11:114'},
 family:{t:'Do something kind for your family',
  ev:'Allah commands kindness to parents right after worshipping Him alone. (Al-Isra 17:23)',
  steps:['Help at home without being asked.','Say something kind to your mother or father today.','Make du’a for your parents: “My Lord, have mercy on them as they raised me when I was small.” (17:24)'],
  enc:'Good deeds wipe away bad ones. Allah sees every small kindness.',ay:'17:24'}
};
export const GHUSL: string[] = ['Make the intention in your heart to purify yourself from major impurity.','Say “Bismillah”.','Wash your hands three times.','Wash your private parts with your left hand, then wash that hand well.','Make a full wudu, as you do for prayer.','Pour water over your head three times, rubbing it into the roots of your hair.','Pour water over your whole body: the right side first, then the left. Make sure water reaches everywhere: under the arms, the navel, behind the knees and between the toes.','Wash your feet last if you did not wash them in your wudu.'];
export type Lesson = { t: string; b: string; ay?: string };
export const LESSONS: Lesson[] = [
 {t:'Feelings are not sins',b:'The Prophet ﷺ taught that Allah forgives the thoughts that pass through the heart until a person acts on them or speaks them (Bukhari 5269). Every time you feel a desire and do not act, you are doing an act of worship.'},
 {t:'Lowering the gaze',b:'The first accidental look is excused; the second is not (Abu Dawud 2149; graded hasan by al-Albani, though some scholars grade its chain weak). Look away, close the app, put the phone down.',ay:'24:30'},
 {t:'Fasting is a shield',b:'The Prophet ﷺ told young people who could not yet marry to fast, because fasting is a shield (Bukhari 5066). Regular fasting, like Mondays and Thursdays, weakens desire.'},
 {t:'A good deed after a bad one',b:'“Follow a bad deed with a good one and it will wipe it out” (Tirmidhi 1987, hasan).',ay:'11:114'},
 {t:'Hope and fear: the two wings',b:'Scholars describe the believer as a bird flying with two wings: hope in Allah’s mercy and fear of His punishment. With only hope, you become careless and keep sinning. With only fear, you despair and give up. Allah puts both together: He is the Forgiving, the Merciful, and His punishment is painful. He accepts the repentance of those who turn back quickly, not of those who wait until death arrives.',ay:'15:49,15:50,4:17,4:18'},
 {t:'Keep it covered',b:'Allah covers the sins of the one who hides them and repents (Bukhari 6069). Repent privately, and get help from someone you trust, not an audience.'}
];
export type SSAItem = { q?: string; by?: string; ay?: string; h?: string };
export const SSA: SSAItem[] = [
 {q:'Having the feeling is not a sin. Acting on it is. Every time you feel it and hold back, you are worshipping Allah.',by:'Summary of the Yaqeen Institute\u2019s position'},
 {ay:'2:286'},{h:'Sahih al-Bukhari 5269'},
 {q:'You are not defined by your desires. A person who struggles and does not act on them is rewarded for the struggle.',by:'Paraphrasing Dr. Omar Suleiman'},
 {ay:'29:69'},{h:'Sahih al-Bukhari 6491'},
 {q:'You did not choose these feelings. You do choose what you do with them. That choice is your test, and Allah sees every single time you choose Him.',by:'Anchor'},
 {ay:'64:16'},{h:'Sahih al-Bukhari 5641'},
 {q:'Many of the scholars\u2019 most famous answers about desire were written for people who were struggling, not for people who had already won. You are in good company.',by:'Anchor, on Ibn al-Qayyim\u2019s al-Da\u2019 wa al-Dawa\u2019'},
 {ay:'94:5,94:6'},{h:'Sahih Muslim 2999'},
 {ay:'12:33'},{h:'Sahih al-Bukhari 6487'},{ay:'29:2'},{h:'Sahih Muslim 2564'}
];
export const MILESTONES = [3,7,14,30,40,100,365];
export const WANT: [string, string][] = [['journey','On the same journey'],['streak','A streak partner with a similar streak'],['fasting','A fasting partner (Mon & Thu)'],['ahead','Someone further along to learn from'],['new','Someone just starting, to encourage']];
