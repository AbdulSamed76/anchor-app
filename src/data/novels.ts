// Anchor novels: original fiction written for this app (so there are no rights to clear), set in Ghana.
// Rules kept in these stories: no hadith and no Qur'an typed into the text. Each chapter can end with an ayah,
// which the app shows from quran.json (`ayah` is a list of "surah:ayah" references). Nothing is graphic.

export type Chapter = { t: string; text: string[]; ayah?: string };
export type Novel = {
  id: string;
  title: string;
  sub: string;
  /** Who it is written for, shown on the cover. */
  age: string;
  /** Hidden for under-13s. */
  adult?: boolean;
  /** Scene drawn on the cover (StoryArt). */
  scene: string;
  cover: [string, string];
  blurb: string;
  chapters: Chapter[];
  /** A short reflection after the last chapter. */
  end: string;
};

export const NOVELS: Novel[] = [
  {
    id: 'room14',
    title: 'The Lamp in Room 14',
    sub: 'A first-year at KNUST and the habit he carried from home',
    age: '16 and older',
    adult: true,
    scene: 'city',
    cover: ['#1E7A4C', '#0F4D2E'],
    blurb: 'Rahman came to Kumasi with a scholarship, a new phone and a secret he had kept since he was fourteen. This is the story of the year he stopped letting the night decide who he was.',
    chapters: [
      {
        t: 'Midnight, Room 14',
        text: [
          'The hostel went quiet at midnight, but Room 14 never really slept. The ceiling fan turned slowly, the corridor light leaked under the door, and on the lower bunk Abdul-Rahman Fuseini lay with his phone above his face like a small, cold moon.',
          'He had told himself the same thing at ten, at eleven and at half past eleven: one more video, something harmless, then sleep. He knew how the night would end. It always ended the same way, with the screen dark, his heart heavy, and a feeling in his chest like he had swallowed a stone.',
          'Across the room his roommate Kofi snored softly. Kofi prayed in his own way at night, kneeling by his bed with his Bible, and Rahman had once caught himself feeling jealous of how simple it looked.',
          'Rahman had not always been like this. At fourteen, in Tamale, a friend had shown him something on a phone behind the market stalls. He had laughed with the others, but that night he could not stop thinking about it. Five years later the habit had grown roots. It came when he was bored. It came when he was lonely. It came most of all when he was tired and far from home.',
          'He turned the phone over and stared at the bottom of the bunk above him. Somewhere in the city a mosque loudspeaker crackled, then fell silent again. Fajr was still hours away.',
          '“I am not a bad person,” he whispered, and he was not sure whom he was telling.',
          'He did not know yet that this was the night it would begin to change. He only knew that he was tired of carrying the stone. Before he slept, he did something he had not done in a long time. He raised his hands in the dark and asked, without many words, for help.',
        ],
        ayah: '13:28',
      },
      {
        t: 'A Voice from Tamale',
        text: [
          'His grandmother called on Saturday, as she always did, at the exact moment the jollof seller was handing him his food.',
          '“Rahman! Are you eating?” Hajia Mariama’s voice filled the phone, warm and loud, as if she were standing beside him under the mango tree outside the hall.',
          '“I am eating, Mma.”',
          '“You sound tired. Are you sleeping?”',
          'He laughed, but the laugh came out thin. She was quiet for a moment, the way she was quiet before she said something important.',
          '“When your grandfather was young,” she said, “he wanted something very badly. I will not tell you what. Every day it called him. Every day he said no, and some days he said yes and cried about it after. Do you know what he told me, many years later? He said the fight was not lost on the days he fell. It was only lost on the days he stopped getting up.”',
          'Rahman sat down on the low wall. A trotro passed, its mate shouting “Kejetia! Kejetia!”',
          '“Mma,” he said slowly, “what did he do, to keep getting up?”',
          '“He prayed when he did not feel like praying. He walked when he could not sit still. And he never stayed alone with the thing that called him. Never.”',
          'After the call he sat with his cooling rice for a long time. Never alone with the thing that called him. He thought about his phone on the pillow at midnight, and for the first time he understood that the bed, the darkness and the closed door were not neutral. They were part of the trap.',
          'That evening, after Maghrib, he stayed a little longer on the prayer mat at the campus mosque. He did not ask for anything clever. He just asked to be someone his grandfather would recognise.',
        ],
        ayah: '2:153',
      },
      {
        t: 'The Plan on the Back of a Receipt',
        text: [
          'The plan was written on the back of a receipt from the photocopy shop, in small, careful letters.',
          'One: the phone sleeps outside the room. Two: no phone in bed, ever. Three: when the urge comes, leave the room and walk. Four: pray Fajr at the mosque, not in the room. Five: tell one person.',
          'Number five was the hardest. He stared at it for two days.',
          'In the end he told Kofi, though not everything. They were sitting on the balcony late one evening, watching the lightning far over Ejisu.',
          '“I have a bad habit with my phone at night,” Rahman said. “Things I should not be watching. I am trying to stop.”',
          'Kofi did not laugh. He was quiet for a while and then he said, “My cousin had the same problem. He used to give his phone to his mother at night like a small boy.” He grinned. “You can give yours to me. I will charge it by my bed. If you want it back before morning, you have to wake me up and explain.”',
          'It was such a simple thing that Rahman almost refused out of pride. But that night his phone slept on Kofi’s side of the room, and for the first time in months he lay in the dark with nothing to hold. The urge came, as he knew it would, like a wave. He got up, washed his face, and walked the length of the corridor and back three times. By the third time it had passed.',
          'At dawn Kofi knocked on the bunk. “Get up, Alhaji. You said Fajr at the mosque. I am coming to run while you pray.”',
          'So it became their habit: Rahman to the mosque, Kofi to the track, both of them meeting at the gate as the sky went from grey to gold. It was not a miracle. It was a receipt, a friend and a walk. But for twenty-three nights it held.',
        ],
        ayah: '24:30',
      },
      {
        t: 'The Night It Came Back',
        text: [
          'The results for the first mid-semester test came out on a Thursday. Rahman had failed Calculus.',
          'He read his index number three times on the notice board, then walked back to the hall without seeing anything. Kofi had travelled home for a funeral. The room was empty. His phone was on his own bed.',
          'Afterwards, he could not even remember deciding. That was the strange thing. There was the failing grade, the empty room, the heaviness, and then it was two in the morning and he was sitting on the floor with his back against the bed, feeling worse than he had ever felt.',
          '“Twenty-three days,” he said out loud. “For nothing.”',
          'The voice in his head was cruel and very convincing. You are a hypocrite. You pray at the mosque and look what you are. Allah is tired of you. Why even try?',
          'He almost believed it. He sat there until the first azan rose over the city, and something in the sound made him stand up. He took a shower and did his ghusl properly, slowly, the way his father had taught him years ago. The water was cold and it shocked him awake.',
          'He did not go to the mosque. He felt too ashamed to stand among the others. He prayed Fajr alone in the room, and in his sujood the words came out broken: “I came back to it. I am sorry. Please do not let me give up.”',
          'When he lifted his head, nothing had changed in the room. The fan still turned. The grade was still on the board. But a small, stubborn thought had come into his mind and would not leave: twenty-three days was not nothing. Twenty-three days was proof that he could.',
        ],
        ayah: '39:53',
      },
      {
        t: 'What Ustaz Sulemana Said',
        text: [
          'On Friday the khutbah was given by Ustaz Sulemana, a small, grey-bearded man who taught Arabic in the town and laughed more than any imam Rahman had ever heard.',
          'He spoke about tawbah. He said it had three parts that the scholars had always taught: to stop the sin, to truly regret it, and to decide firmly not to go back. “And if you go back,” he said, looking around the room as if he could see into every chest, “you do it again. You stop, you regret, you decide. The door does not close because you knocked on it many times.”',
          'Rahman felt his face burn. He was sure the ustaz was speaking only to him.',
          'After the prayer he waited by the shoe rack until the crowd thinned. His mouth was dry. “Ustaz,” he said, “can I ask you something private?”',
          'They sat on the steps outside. Rahman did not give details, and the ustaz did not ask for them. He only listened, nodding slowly, his prayer beads moving through his fingers.',
          '“My son,” he said at last, “Shaytan has two tricks for a young man like you. Before the sin he says, it is small, Allah is merciful. After the sin he says, it is huge, Allah will never forgive you. He lies both times. Before, remember that it is serious. After, remember that Allah’s mercy is bigger.”',
          'Then he told Rahman to follow every slip with a good deed: a charity, a prayer, a kindness, something real. “You cannot only fight the darkness,” he said. “You must also light a lamp.”',
          'That afternoon Rahman bought two bags of pure water and gave them to the boys who carried loads at the lorry station. It was a small thing. But walking back, he felt lighter than he had in a week.',
        ],
        ayah: '25:70',
      },
      {
        t: 'Ninety Days and a Lamp',
        text: [
          'The rains came to Kumasi and went again. Rahman kept a small notebook now. He did not write what he had done; he wrote what he had felt before the urge came. Tired. Bored. Lonely. Failed a test. Argued with Dad. Slowly the pages showed him a map of himself, and on the map he could see the danger before he reached it.',
          'He slipped two more times that semester. Each time he did what the ustaz had said: stop, regret, decide, and then light a lamp. Each time the fall was shorter and the getting up was quicker.',
          'He passed Calculus on the resit, by four marks. Kofi bought him a bottle of Malta Guinness to celebrate and gave a long, ridiculous speech on the balcony.',
          'Near the end of the year a first-year boy from Wa moved into the room next door. Rahman noticed him in the corridor at one in the morning, phone glowing, eyes red. He recognised the look the way you recognise your own handwriting.',
          'He did not preach. He knocked on the door the next day with two packets of biscuits and said, “We run at dawn, me and Kofi. Well, Kofi runs. I go to Fajr. You can come to either one.”',
          'The boy came to Fajr. Then he came again.',
          'On the last night before the holidays, Rahman stood on the balcony and looked out at the lights of the city. His phone was charging on Kofi’s side of the room, as it had for most nights of the year. He was not cured. He knew that now. But he was no longer alone with the thing that called him, and he no longer believed the voice that said he was finished.',
          'He thought of his grandmother, of his grandfather getting up again and again, and he smiled. Somewhere in Tamale, he hoped, someone was praying for him. And here in Kumasi, he was praying for someone too.',
        ],
        ayah: '65:3',
      },
    ],
    end: 'Rahman did not win in one night. He won by changing small things: where the phone slept, who knew, what he did when the wave came, and what he did after a fall. Which one small thing could you change tonight?',
  },
  {
    id: 'amina',
    title: 'Amina and the Harmattan Window',
    sub: 'A top student in Accra who thought struggling made her a hypocrite',
    age: '13 and older',
    adult: true,
    scene: 'crescent',
    cover: ['#2C7DB5', '#123F5C'],
    blurb: 'Everyone in Nima knew Amina as the girl with the best grades and the neatest hijab. Nobody knew about the nights. This is the story of the dry season she stopped hiding from Allah, and from herself.',
    chapters: [
      {
        t: 'The Girl Everyone Asked',
        text: [
          'At Accra Girls, everyone asked Amina. They asked her for the chemistry notes, for the right answer in Elective Maths, for the meaning of a word in English Literature. In her compound in Nima, the aunties asked her to help their children with homework, and the younger girls asked her how to tie their scarves the way she did.',
          'Amina always said yes. Being the girl everyone asked felt safe. It felt like being good.',
          'But at night, in the small room she shared with nobody since her older sister married, there was something nobody asked about. It had started with stories on a reading app, romantic ones that slowly became something else, and then videos that she found by accident and kept finding on purpose.',
          'She prayed all five prayers. She read Qur’an on Fridays. And still, most weeks, the nights won.',
          'The harmattan had come early that year. The air was dry and dusty, the sky white, and every morning a thin layer of red dust covered the window sill. Amina wiped it with her finger before school and thought: that is what I am like. Clean on the outside, dust in the corners.',
          'One evening after Isha she sat on her prayer mat for a long time without getting up. She did not know how to begin talking to Allah about something she had never said aloud to anyone. In the end she simply said, “You already know. Please help me know what to do.”',
        ],
        ayah: '29:45',
      },
      {
        t: 'A Hypocrite in a Hijab?',
        text: [
          'Auntie Zuweira was a nurse at Korle Bu who came home on Sundays with stories about the ward and a bag of oranges for everyone. She was the only adult Amina knew who never seemed shocked by anything.',
          'It was Auntie Zuweira who noticed. Amina had fallen asleep on the sofa on a Sunday afternoon, her phone sliding from her hand, and when she woke her aunt was sitting beside her, peeling an orange.',
          '“You are tired, my dear,” she said. “Not school tired. Something else tired.”',
          'Amina did not plan to cry. But the tears came anyway, and somehow the words came after them, quietly, in pieces. She told her aunt that she had a habit she hated. That she prayed and still fell. That she wore hijab and felt like a liar.',
          '“I am a hypocrite,” she said. “Everybody thinks I am good.”',
          'Auntie Zuweira handed her a piece of orange. “A hypocrite,” she said, “is someone who does not care, and pretends to. You care so much it is making you sick. That is not hypocrisy, Amina. That is a believer in a fight.”',
          'She told Amina that this struggle was more common than she thought, among girls as well as boys, and that it was nothing to be destroyed by. She did not shout and she did not tell anyone. She only asked one question: “When does it happen? What time, what place, what feeling?”',
          'Amina had never thought about it like that. She had only ever thought about how bad she was. Now, for the first time, she began to think about how it worked.',
        ],
        ayah: '2:286',
      },
      {
        t: 'The Notebook',
        text: [
          'The notebook was green, with a picture of a crescent moon on the cover that Amina had drawn herself in Form One. She had never found a use for it. Now she did.',
          'Every time the urge came, she wrote three things: the time, where she was, and how she felt. Not what she did, only what came before it.',
          'After two weeks she sat on her bed and read it from the beginning, and what she saw surprised her. It almost never happened on school days when she was busy. It happened late at night after she had studied for hours. It happened after her mother shouted at her. It happened most of all when she was lying in bed with her phone, telling herself she was just going to read one chapter.',
          '“So the enemy is not only the videos,” she said to herself. “It is tired-Amina-in-bed-with-the-phone.”',
          'She made rules that felt almost silly. She studied at the table, not on the bed. At ten o’clock the phone went to charge in the sitting room, beside her mother’s. When she felt the heaviness after an argument, she went and made tea, or called Fatima from the Qur’an circle, or simply went to the window and watched the dusty street until the feeling passed.',
          'Some nights the rules held and some nights they did not. But the notebook kept telling her the truth, and the truth was less frightening than the shame had been.',
        ],
        ayah: '94:5,94:6',
      },
      {
        t: 'Rain in the Harmattan',
        text: [
          'It rained once that dry season, a strange, short rain in the middle of January that made the dust smell like earth again.',
          'It rained on the night Amina fell after forty days.',
          'She had been doing well. She had stopped thinking about it every hour. Then there was a family wedding, a long day, too much noise, a cousin who teased her about being too serious, and she came home exhausted and took her phone into her room “just for a minute”.',
          'Afterwards she lay listening to the rain on the iron roof and felt the old shame rise up like water. Forty days. And now this.',
          'But something was different from before. She did not lie there telling herself she was worthless until Fajr. She got up. She made wudu, then she showered properly. She prayed two rak‘ahs, and afterwards she spoke to Allah honestly, as if she were talking to the One who already knew everything, because He did.',
          '“I fell,” she said. “I am sorry. I know what tired me out. I will try again tomorrow. Please do not let me hate myself so much that I stop.”',
          'In the morning she wrote in the notebook: Wedding. Exhausted. Phone in room. She drew a small circle around the last three words. Then underneath she wrote: Forty days is not lost. It is practice.',
        ],
        ayah: '3:135',
      },
      {
        t: 'Letter to a Younger Amina',
        text: [
          'At the end of the term the Qur’an circle at the mosque asked each girl to write a letter to her younger self. Most of the girls wrote about exams or friendships. Amina wrote this:',
          '“Dear Amina at fourteen. You are going to find things that will pull at you in the dark. You will think you are the only girl in the world who struggles like this. You are not.',
          '“You will think that falling means you are a hypocrite. It does not. It means you are a human being who is trying.',
          '“You will think the answer is to hate yourself more. It is not. The answer is to understand yourself better: when you are tired, when you are lonely, when you are angry. The answer is to tell one trusted person. The answer is to put the phone outside your room and to keep your prayer even on the days you feel you do not deserve to pray.',
          '“You will fall sometimes. Every time, get up quickly and do something good. Allah is closer than the dust on your window.',
          '“Love, Amina at seventeen.”',
          'She did not read it out. She folded it and kept it in the green notebook. But when the teacher collected the other letters, Amina stayed behind and asked if she could help with the younger girls’ class next term. “Some of them might need someone to talk to,” she said.',
          'Outside, the harmattan was lifting. The sky was blue again for the first time in weeks.',
        ],
        ayah: '11:114',
      },
    ],
    end: 'Amina’s turning point was not a perfect week. It was the day she stopped asking “Why am I so bad?” and started asking “When does it happen, and what can I change?” Try keeping your own notebook for two weeks.',
  },
  {
    id: 'lanterns',
    title: 'Yusif and the Forty Lanterns',
    sub: 'A boy in Kumasi, a Ramadan contest and a brave choice',
    age: 'All ages',
    scene: 'garden',
    cover: ['#C2851A', '#7A4E0B'],
    blurb: 'Yusif is ten, lives near the big mosque in the Zongo, and wants more than anything to win the Eid lantern contest. But this Ramadan he will learn that the bravest thing he does has nothing to do with lanterns.',
    chapters: [
      {
        t: 'The Lantern Contest',
        text: [
          'Every Ramadan, the imam of the big mosque in Yusif’s neighbourhood announced the lantern contest. Children made lanterns from tins, bottles, paper and wire, and on the night before Eid they carried them through the streets. The most beautiful lantern won a new bicycle.',
          'Yusif wanted that bicycle more than he had ever wanted anything.',
          'He was ten years old, small for his age, with a gap in his front teeth and a laugh that made his grandmother laugh too. He lived with his mother, his father, his little sister Habiba, and a goat named Captain who ate everything, including once a whole exercise book.',
          '“This year,” Yusif told Habiba, “I will make forty lanterns. Forty! One big lantern made of forty small lanterns. Nobody has ever done that.”',
          'Habiba, who was six, thought this was the best idea anyone had ever had.',
          'So every evening after breaking the fast, when the dates and the koko and the waakye were finished, Yusif sat on the veranda with old milk tins, nails and a hammer, making holes in patterns of stars and crescents. Captain the goat watched him suspiciously.',
          '“It is not for eating,” Yusif told Captain firmly. “It is for winning.”',
        ],
        ayah: '16:97',
      },
      {
        t: 'The Phone at the Party',
        text: [
          'In the middle of Ramadan, Yusif’s best friend Kwabena had a birthday party. Kwabena was a Christian, and his mother had kindly made the party in the evening so that Yusif could come after he broke his fast.',
          'There was jollof and chicken and a cake with blue icing. There was music and a football game in the yard. And there was Kwabena’s big cousin, who was fifteen and had a new phone that everyone wanted to look at.',
          'At first it was funny videos: a cat falling off a wall, a man dancing at a wedding. The boys crowded round, laughing. Then the cousin smiled a strange smile and said, “Wait, wait, look at this one.”',
          'It was not a funny video. It showed grown-ups who were not properly dressed, doing things that made Yusif’s stomach feel tight and strange. Some of the boys giggled. Some went quiet.',
          'Yusif felt his face grow hot. A small voice inside him said: keep looking, everyone else is. But another voice, a quieter one, said: this is not for you. Look away.',
          'He remembered the story of the prophet Yusuf, the one he was named after, who ran to the door when something wrong was in front of him.',
          'So Yusif did something that felt very hard. He stepped back. “I’m going to play football,” he said, a little too loudly, and he walked out into the yard where the air was cool and the ball was waiting.',
          'After a moment, Kwabena followed him. Then two more boys.',
        ],
        ayah: '24:30',
      },
      {
        t: 'Telling Mama',
        text: [
          'Yusif could not sleep that night. The pictures kept coming back into his mind, and he felt as if he had done something wrong, even though he had walked away.',
          'In the morning, at suhoor, his mother noticed he was not eating his bread.',
          '“What is it, my son?” she asked.',
          'Yusif looked at his plate. He was afraid that if he told her, she would be angry. Maybe she would not let him visit Kwabena again. Maybe she would think he was bad.',
          'But his teacher at the madrasa always said that a Muslim tells the truth even when it is hard. So, very quietly, he told her everything.',
          'His mother was quiet for a moment. Then she put her arm around him and pulled him close.',
          '“You did a very brave thing,” she said. “Do you know how many grown men cannot do what you did? You looked away and you walked away. And then you told me. I am proud of you.”',
          '“But I keep seeing it in my head,” Yusif whispered.',
          '“That happens,” his mother said gently. “It is not your fault. When it comes, say A‘udhu billah, and think of something good: your lanterns, Captain eating your homework, Habiba’s terrible singing.” Yusif laughed despite himself. “And if it keeps bothering you, you come and tell me again. Any time. Okay?”',
          '“Okay,” said Yusif. And he ate his bread after all.',
        ],
        ayah: '33:70',
      },
      {
        t: 'The Broken Lantern',
        text: [
          'Three days before Eid, the forty-lantern lantern was finished. It hung from the veranda roof like a small galaxy, and when Yusif put candles inside, it threw stars and crescents onto every wall.',
          'Then disaster came. A boy from the next street, Iddrisu, was playing football in the lane. The ball flew over the wall, hit the lantern, and brought the whole thing crashing to the floor. Tins rolled everywhere. Wire snapped. Twelve of the forty lanterns were crushed flat.',
          'Iddrisu stood at the gate with his mouth open. “I’m sorry! I’m sorry! I didn’t mean it!”',
          'Yusif felt anger burning up from his toes to the top of his head. He wanted to shout. He wanted to throw the ball into the gutter. He wanted to tell everyone that Iddrisu had ruined everything on purpose.',
          'Instead, he took a very long breath. It was Ramadan, after all, and he was fasting, and his grandmother always said that the fast is not only from food but from anger too.',
          '“It’s okay,” he said, though his voice shook. “It was an accident.”',
          'Iddrisu looked at the broken tins. Then he looked at Yusif. “I can help you fix it,” he said. “My uncle is a welder. He has wire and a soldering iron.”',
          'So for the next two nights, Yusif, Iddrisu, Habiba, Kwabena and even Iddrisu’s uncle sat on the veranda fixing lanterns. They laughed a lot. Captain ate one of the paper stars. By the end, the lantern was not exactly the same as before. It was bigger, because Iddrisu had added his own lanterns too.',
        ],
        ayah: '42:43',
      },
      {
        t: 'Eid Morning',
        text: [
          'On the night before Eid, the children of the neighbourhood carried their lanterns through the streets. There were lanterns shaped like mosques and moons, like stars and boats. There was one shaped like a giant fish, which everyone agreed was a little bit strange.',
          'Yusif and Iddrisu carried the forty-lantern lantern together on a long pole, with Habiba walking in front like a very serious guard.',
          'They did not win the bicycle. A girl named Salamatu won it with a lantern shaped like the big mosque itself, with tiny windows lit from the inside. Yusif had to admit it was the most beautiful thing he had ever seen.',
          'He thought he would feel sad, but he did not. Walking home, with the lanterns glowing and the takbir rising from the mosque, he felt full in a way that had nothing to do with food.',
          'In the morning, wearing new clothes, he stood in the Eid prayer between his father and Kwabena’s cousin, who had come to watch from the edge of the crowd. After the prayer the cousin came up to him, awkward and shy.',
          '“That night at the party,” he said, “when you walked away. I was angry at first. But then I thought about it. You were right. I deleted that stuff.”',
          'Yusif did not know what to say, so he just smiled his gap-toothed smile and said, “Eid Mubarak.” Then he ran off to find his grandmother, who had promised him the biggest piece of meat in the pot.',
          'That night, falling asleep, Yusif thought about the lanterns, and about looking away, and about telling Mama, and about not shouting at Iddrisu. He had not won the bicycle. But he had a feeling, deep down, that Allah had seen all of it, and that was better than any prize.',
        ],
        ayah: '13:28',
      },
    ],
    end: 'Yusif did four brave things: he looked away, he walked away, he told the truth, and he forgave. None of them won him a bicycle. All of them made him stronger. Which one would be the hardest for you?',
  },
];
