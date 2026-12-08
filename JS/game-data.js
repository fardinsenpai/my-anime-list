/* ══════════════════════════════════════════════════════════════════════
   GUESS THE ANIME - clue database
   Every anime has clue sets that run from "nearly impossible" to "easy".
   Two sets per anime, the fifteen headline titles get a third one.
   The clues are written from what the series is actually about - no card
   numbers, no episode counts pulled out of the site.
   ══════════════════════════════════════════════════════════════════════ */
window.GUESS_CLUES = {
  "My Hero Academia": {
    alt: ["mha", "my hero academia", "boku no hero academia"],
    sets: [
      [
        'A superhero story where the powers are inherited, not born',
        'The hero society runs on a fancy ranking system everyone wants to climb',
        'The strongest hero alive has gone missing and the world is quietly rotting',
        'Crunchyroll Anime of the Year in 2026 for its final season',
        'The hero with the biggest power is the one who needs it most - Deku'
      ],
      [
        'Everyone in this world has a quirk, and the good guys wear hero suits',
        'The main hero is all willpower and no natural talent',
        'A villain with a huge body and a huge ego is the main threat',
        'The school that trains the next generation of heroes also breeds its villains',
        'The hero with the biggest power is the one who needs it most - Deku'
      ]
    ]
  },
  "Naruto": {
    alt: ["naruto", "naruto shippuden"],
    sets: [
      [
        'An OG anime about a loud, clumsy boy who wants to be acknowledged',
        'The hero has a low IQ but a ridiculous amount of strength and power',
        'Friendship is the real power system - his teammates carry him again and again',
        'Like master, like student - the village elder raised him and believes in him',
        'A famous line about never giving up, shouted more than any other'
      ],
      [
        'A ninja village that seals away a monster and a boy who is half that monster',
        'The hero\'s loud, desperate and completely hopeless at being liked',
        'His rival is the opposite of him: cold, talented and driven by hatred',
        'The story runs for two long wars, each one dragging in a village of rivals',
        'Nine tails, one village, one boy who wants to be Hokage'
      ]
    ]
  },
  "One Piece": {
    alt: ["one piece", "onepiece"],
    sets: [
      [
        'A pirate crew chasing the most famous treasure in the world',
        'The captain is made of rubber and laughs through everything',
        'A crew built entirely out of monsters, robots and a talking reindeer',
        'The straw hat is not an accessory, it is a promise',
        'The crew\'s cook fights with kicks and the navigator cries and still hits'
      ],
      [
        'The longest running anime still going, on a sea of endless islands',
        'A rubber boy who was sentenced to hang for stealing a fruit',
        'His captaincy is the one thing nobody doubts',
        'Every island is a whole story, and the crew keeps collecting friends',
        'A straw hat, a crew, and the last piece of the One Piece'
      ]
    ]
  },
  "Demon Slayer: Kimetsu no Yaiba": {
    alt: ["demon slayer", "kimetsu no yaiba", "kemono no souja"],
    sets: [
      [
        'The hero is gentle, kind and gets himself killed over and over',
        'The monsters are born from human emotions',
        'A breathing technique that has to be finished in one breath, or you die',
        'Crunchyroll Anime of the Year in 2020',
        'A family of demon hunters where the strongest one cannot stop dying'
      ],
      [
        'Slayers drink a rare tea, blow smoke and cut monsters before sunrise',
        'Every new generation has to keep inheriting an unfinished fight',
        'The sister is the reason the whole story exists',
        'Nico, Shinobu and the final breath',
        'The swordsman is a human who carries a demon inside him'
      ]
    ]
  },
  "Jujutsu Kaisen": {
    alt: ["jjk", "jujutsu kaisen"],
    sets: [
      [
        'A modern story about cursed spirits and the people who hunt them',
        'The hero is a kind, ordinary schoolboy with a terrifying hidden power',
        'The strongest teacher is a teacher first and a monster second',
        'Crunchyroll Anime of the Year in 2021 and again in 2024',
        'A finger curse, a black flash and a very loud, very young black-haired kid'
      ],
      [
        'Curses are born from human fear and they eat people',
        'The main character swallows a cursed object to survive and changes forever',
        'A teacher who sealed the strongest curse in history by executing himself',
        'The story is about a student who refuses to grow up',
        'Gojo, Geto and a finger'
      ],
      [
        'The strongest ever is sealed away and the second strongest runs the school',
        'The hero is funny on purpose and hides real pain under the jokes',
        'His dead best friend is the reason he keeps moving',
        'Cursed energy and a technique called the Black Flash',
        'Sukuna, Gojo and the Shibuya incident'
      ]
    ]
  },
  "Attack on Titan": {
    alt: ["aot", "attack on titan", "shingeki no kyojin"],
    sets: [
      [
        'Humanity lives inside walls and something eats through them',
        'The hero\'s family is massacred in front of him and he joins the army',
        'The enemy turns out to be the people inside the walls all along',
        'Crunchyroll Anime of the Year in 2022 for the final season',
        'A basement, a titan with a grin, and a survey corps of three friends'
      ],
      [
        'The walls are not a mystery, they are a cage',
        'A boy with a colossal power joins the scouts after his mother dies',
        'The strongest soldier fights for the other side',
        'The story asks who the real enemy is',
        'Odmiel, the Coordinate and the basement'
      ]
    ]
  },
  "Death Note": {
    alt: ["death note"],
    sets: [
      [
        'A notebook that kills anyone whose name is written in it',
        'The hero is a bored genius who thinks he is the god of the new world',
        'The detective chasing him is the only person who can find him',
        'The rule that makes it work: you have to know the face and the name',
        'A strawberry cake, a detective and a notebook with a dark side'
      ],
      [
        'Two teenagers, one notebook, one police detective',
        'The rules of the notebook are the whole game',
        'The detective L is the strangest person alive',
        'The killer is named Kira and the world calls him a god',
        'Light Yagami, L and the Kira hunt'
      ]
    ]
  },
  "Fullmetal Alchemist Brotherhood": {
    alt: ["fma", "fullmetal alchemist", "fullmetal alchemist brotherhood", "hagaren"],
    sets: [
      [
        'Two brothers who broke the biggest taboo and pay for it every single day',
        'The younger one is the strongest alchemist in the country',
        'The older one cannot use alchemy at all but refuses to quit',
        'A pocket watch, a red coat and the promise to come back',
        'Their search is for the Philosopher\'s Stone, which cost them their mother'
      ],
      [
        'Alchemy is real science in this world and it costs a price',
        'The hero lost his leg and his eye hunting his mother',
        'The enemy is a chimera who used to be a friend',
        'The strongest army in the country is run by people who lost their humanity',
        'Two brothers, one search, one stone'
      ]
    ]
  },
  "Hunter X Hunter": {
    alt: ["hxh", "hunter x hunter"],
    sets: [
      [
        'A world where people hunt monsters for a living and for the money',
        'The hero is a boy who is too good at everything and hates fighting',
        'The darkest arc of the show has nothing to do with monsters',
        'Nets, Nen, a green coat and a license card',
        'His father is one of the strongest hunters alive and hates him for it'
      ],
      [
        'A boy grows up to be stronger than his father',
        'His best friend is missing an arm and is still cheerful',
        'The Chimera Ant arc broke the manga\'s art style on purpose',
        'Gon, Killua, Hisoka and the exam',
        'The Hunter Exam is a bloodbath with a friendly face'
      ]
    ]
  },
  "One-Punch Man": {
    alt: ["opm", "one punch man"],
    sets: [
      [
        'The sidekicks are the actual interesting characters',
        'The strongest villain wants to be the hero instead',
        'A hero who beats every monster with one punch and is bored by it',
        'The hero is a salaryman who keeps the hero job as a part-time hobby',
        'A cape, a helmet and a single punch'
      ],
      [
        'Comedy where the strongest thing alive is also the most tired thing alive',
        'The main hero has no motivation left',
        'A cyborg disciple and a hero who only wants to be a hero',
        'The monsters keep getting weirder and the hero keeps not caring',
        'Saitama, Genos and a punch'
      ]
    ]
  },
  "Chainsaw Man": {
    alt: ["chainsaw man"],
    sets: [
      [
        'A devil hunter who works for the government and is always broke',
        'His best friend wants to be strong enough to save him',
        'The devil that lives inside him is the strongest thing in the room',
        'Denji, Power, Aki and a chainsaw',
        'The hero can turn into a chainsaw but that costs him his humanity'
      ],
      [
        'The devil hunter who wants an ordinary life and cannot have it',
        'His friend gave her life for him and it changed everything',
        'Public fear makes devils stronger',
        'Denji, Power and the smell of blood',
        'Blood fiend, fiend, and a very small power called the chainsaw'
      ]
    ]
  },
  "Solo Leveling": {
    alt: ["solo leveling", "level up"],
    sets: [
      [
        'The weakest hunter in the whole world gets the rarest system ever',
        'He has no mana and nobody believes him',
        'The system gives him daily quests and two free stat boosts',
        'Crunchyroll Anime of the Year in 2025',
        'Sung Jinwoo, the double shadow and the least bad of the hunters'
      ],
      [
        'A broke hunter is the only one who can use the rarest gate',
        'The hero looks like nobody and hits like everybody',
        'Monsters are ranked from E to S and he climbs past all of them',
        'His shadow is a separate fighter that grows stronger than he does',
        'Jinwoo, the system window and the shadow army'
      ]
    ]
  },
  "Blue Lock": {
    alt: ["blue lock"],
    sets: [
      [
        'A football academy that traps its players to build one striker',
        'The hero is a selfish striker who only wants to be the best',
        'The whole national team has to survive a machine that devours talent',
        'The coach\'s plan is brutal and works',
        'Egineering, the Blue Lock facility and a forward who only wants goals'
      ],
      [
        'Football as a war against a machine that turns players into weapons',
        'The main striker is arrogant, cold and obsessed with scoring',
        'A rival midfielder who has to drag him onto the pitch',
        'The story is about what happens when a sport becomes a weapon',
        'Isagi, Rin and the Blue Lock project'
      ]
    ]
  },
  "Tokyo Revengers": {
    alt: ["tokyo revengers", "tokyo revengers"],
    sets: [
      [
        'A delinquent who jumps back in time to save his friends',
        'The hero travels to the past because his future is a prison',
        'Time travel here is a loop that keeps correcting itself',
        'Every death in the present is caused by something in the past',
        'Takemichi, the gang, and going back again'
      ],
      [
        'A guy who is too weak to fight gets the one power that lets him cheat time',
        'His crew keeps dying and he keeps resetting the day',
        'The villain is the friend he is trying to save',
        'The rules of the timeline are the real villain',
        'A leash, a timer and a punch that rewinds time'
      ]
    ]
  },
  "Spy X Family": {
    alt: ["spy x family", "spy family"],
    sets: [
      [
        'Each of them has a secret job and lies to the other two at the table',
        'The little girl reads minds and is the only honest one',
        'Twilight, Yor, Anya and a dog with a computer in his head',
        'A spy, an assassin and a telepath pretending to be a family',
        'Every mission ends with them being a normal family for an hour'
      ],
      [
        'The wife is a killer and the husband cannot tell',
        'The daughter is a mind reader at school',
        'The comedy comes from three liars trying to keep one home',
        'Anya, Yor and the bond they do not know they have',
        'A fake marriage, three fake people, one real family'
      ]
    ]
  },
  "Haikyuu!!": {
    alt: ["haikyuu", "haikyuu!!"],
    sets: [
      [
        'A very short volleyball player who joins a high school team',
        'The hero is the shortest player in the room and the best at the net',
        'The team is the worst in the school and reaches the national stage',
        'The captain is loud and works harder than anyone',
        'Hinata, Kageyama and the training camp'
      ],
      [
        'Volleyball as a character study about a boy who never gives up',
        'His team is full of first years with one very short captain',
        'The team wins the spring tournament and reaches the nationals',
        'He is called the Greatest Decoy and hates that title',
        'Tobio, the Nightcrows and a very loud team'
      ]
    ]
  },
  "Vinland Saga": {
    alt: ["vinland saga"],
    sets: [
      [
        'The hero\'s father is a famous warrior and a manipulative murderer',
        'He joins a raider crew and then a farm',
        'The story is really about what violence does to the people who use it',
        'A young Viking who wants to be a warrior and ends up questioning war',
        'Thorfinn, Canute and the quiet farm in Jutland'
      ],
      [
        'The main character is a killer who cannot stop killing',
        'The second half is about a slave trader who gives up violence',
        'It asks whether revenge is ever worth it',
        'A Viking saga that turns into a story about peace',
        'Thorfinn, Helga and the long road to Canute\'s kingdom'
      ]
    ]
  },
  "Mob Psycho 100": {
    alt: ["mob psycho", "mob psycho 100"],
    sets: [
      [
        'A psychic middle schooler with a boring personality and a monstrous power',
        'The hero has to hide his power because it terrifies people',
        'The mentor is a suit-wearing creep who teaches him to be normal',
        'The strongest enemy is the one who also wants to be a hero',
        'Shigeo, Reigen and a mop'
      ],
      [
        'The hero is named after his mop and is the strongest thing alive',
        'He is a salaryman at heart and hates fighting',
        'His power only grows when his emotions are ignored',
        'A masked villain keeps trying to be a hero too',
        'Mob, Reigen, and a boring life with a loud friend'
      ]
    ]
  },
  "Frieren Beyond Journey's End": {
    alt: ["frieren", "frieren beyond journey's end", "sousou no frieren"],
    sets: [
      [
        'The hero is almost emotionless and very, very slow at everything',
        'The story is about the time you waste before you understand time',
        'An elf mage retracing a decade-long journey after her hero dies',
        'The people she meets now are the friends of the dead hero',
        'Frieren, Fern, Stark and a very long goodbye'
      ],
      [
        'A thousand years of life and still no idea how to talk to people',
        'The comedy comes from a mage who cannot read the room',
        'A frozen elf, a human apprentice and a dwarf warrior',
        'Every new friend makes the loss hit harder',
        'The journey is a re-walk of a friend\'s adventure'
      ]
    ]
  },
  "Dandadan": {
    alt: ["dandadan"],
    sets: [
      [
        'A boy who sees aliens and a girl who sees yokai, and they call each other crazy',
        'The hero is a loser who fights for his crush',
        'The heroine is tough, rich and completely believes in the supernatural',
        'Their grandfathers bet each other about the other grandchild',
        'Momo, Okarun, aliens and yokai'
      ],
      [
        'Two teenagers, one alien girlfriend, one yokai boyfriend',
        'They are each other\'s opposite and each other\'s problem',
        'The comedy mixes romance, horror and absurd powers',
        'Grandpa bets Grandpa',
        'Okarun, Momo and things that go bump in the night'
      ]
    ]
  },
  "Kaiju No. 8": {
    alt: ["kaiju no 8", "kaju no 8"],
    sets: [
      [
        'A guy who can turn into a monster but is a nobody on the inside',
        'The hero is a middle of the road fighter who joined the defence force',
        'The scale is city-sized and the stakes are real',
        'A Kafka-esque twist: the strongest guy is actually the weakest of the group',
        'Kafka Hibino, Reno and a punch that ends fights'
      ],
      [
        'The strongest hero alive is a boring salaryman with a monster inside',
        'The defence force recruits him because it needs the numbers',
        'His friend is the loudest captain in the force',
        'Every episode is a city defence with a punchline',
        'Kafka, the 3rd division and a 10-metre punch'
      ]
    ]
  },
  "Wind Breaker": {
    alt: ["wind breaker"],
    sets: [
      [
        'A delinquent is dragged into a school that is run by a street gang',
        'The hero is violent, honest and terrible at school',
        'The school is the most feared in town and its rules are insane',
        'The story is about a boy choosing what kind of person to be',
        'Haruka, the Furin and a brawl after every lesson'
      ],
      [
        'A middle schooler who runs the school\'s delinquent club',
        'He picks fights first and thinks later',
        'The rival he meets at the other school changes him a bit',
        'It is a story about friendship and violence in equal parts',
        'Haruka, Ren and the rules of the street'
      ]
    ]
  },
  "Classroom of the Elite": {
    alt: ["cote", "classroom of the elite"],
    sets: [
      [
        'A school that openly ranks students and lets the weak ones be destroyed',
        'The hero is a loner who is also secretly the strongest',
        'The whole point of the story is that he is not allowed to use his power',
        'A girl who is exactly as ruthless as him',
        'Ayanokoji, Horikita and a school that eats its students'
      ],
      [
        'The best student in the country enters the worst class on purpose',
        'He has no real goal and that is the joke',
        'The classes are allowed to bully each other',
        'Every arc is someone trying to break him',
        'Ayanokoji, Karuizawa and white room tactics'
      ]
    ]
  },
  "Hell's Paradise": {
    alt: ["hells paradise", "hell's paradise"],
    sets: [
      [
        'Assassins are sent to an island to make the strongest medicines',
        'The hero is a swordsman who has killed for a living since he was a boy',
        'The island is beautiful and completely lethal',
        'The ending is one of the most brutal in shonen',
        'Gaki, Gabimaru and the island of death'
      ],
      [
        'An executioner on a tropical island full of monsters',
        'The strongest assassin there is a nobody who wants out',
        'A village of people who failed and now live there',
        'Every fight has a price',
        'Gaki and the hell they built'
      ]
    ]
  },
  "Fire Force": {
    alt: ["fire force", "enen no shinjobutai"],
    sets: [
      [
        'The hero is an impulsive cadet with an infernal flame',
        'The world keeps ending and the company keeps going',
        'Ben, Captain Obi and a flame that wants to consume',
        'Firefighters who put out fires that are actually monsters',
        'An old firefighter mentor and a fire company of misfits'
      ],
      [
        'The main hero is a delinquent who cannot sit still',
        'The company is a family that argues like family',
        'Villains are born out of human obsession',
        'A world where fire is alive and eats people',
        'Ben, the Special Fire Force Company and a blue flame'
      ]
    ]
  },
  "Black Clover": {
    alt: ["black clover"],
    sets: [
      [
        'The hero has no magic at all and enormous determination',
        'The story runs long but the friendships are the point',
        'A magicless boy who wants to be the Wizard King',
        'His grimoire is a five-leaf clover that cannot be used by anyone',
        'Asta, Yuno and a clover that hates him'
      ],
      [
        'An orphan with zero talent and the loudest dream there is',
        'The rival is the opposite: born with enormous magic and a kind heart',
        'The devil brought them all together',
        'Asta, the bull, the water wizard and the king',
        'The Wizard King is the strongest of them all'
      ]
    ]
  },
  "Mushoku Tensei Jobless Reincarnation": {
    alt: ["mushoku tensei", "jobless reincarnation"],
    sets: [
      [
        'A man is reborn into a fantasy world with a second chance at life',
        'The hero decides, coldly, to live his new life without any morality',
        'The first arc is about finding a teacher who will not let him coast',
        'The story is famous for its art and its very long opening arc',
        'Rudeus, Roxy and a world with magic and swords'
      ],
      [
        'A perverted man gets a body back and treats his new life like a game',
        'He fixes his past mistakes with money and ruthlessness',
        'His teacher is a water mage who takes him to a magic school',
        'The second half changes the genre completely',
        'Rudeus and the two lives at once'
      ]
    ]
  },
  "Dr.Stone": {
    alt: ["dr stone", "dr.stone", "drstone"],
    sets: [
      [
        'A science genius wakes up in a world where every human has turned to stone',
        'The hero is the sharpest mind alive and says it out loud',
        'The whole story is about rebuilding civilisation from scratch',
        'A king, a scientist and a strong teenager are the main three',
        'Senku, Tsukasa and the ten billion percent of science'
      ],
      [
        'The hero rebuilds a phone, a drill and then a whole civilisation',
        'He makes oil in a few scenes because he is that good',
        'The best friend is the muscle, the mentor is the king',
        'Every person on Earth is a statue except the ones with green hair',
        'Senku, Taiju, Kohaku and science'
      ]
    ]
  },
  "Horimiya": {
    alt: ["horimiya", "hyouka", "horimiya anime"],
    sets: [
      [
        'A quiet girl who can see through everything and a boy who acts on it',
        'The heroine has no filter and the hero is a troublemaker',
        'Every chapter is one tiny slice of life with a big payoff',
        'The art is soft and the mood is warm and a little sad',
        'Hori, Miyamura and the little moments'
      ],
      [
        'Two classmates who could destroy each other and choose to be kind',
        'The girl reads people perfectly and says it out loud',
        'The boy looks like a punk and is actually the softest person alive',
        'There is no battle and no world to save, just school life',
        'Hori, Miyamura, Izumi and small everyday things'
      ]
    ]
  },
  "Kaguya Sama - Love Is War": {
    alt: ["kaguya sama", "kaguya", "love is war"],
    sets: [
      [
        'Two student council members who are too proud to confess',
        'The ice queen offers the boy a choice: confess or she confesses',
        'Every episode is a new scheme to make the other one speak first',
        'The comedy is a battle of wits with zero physical fights',
        'Kaguya, Miyuki and the confession that never comes'
      ],
      [
        'The student council president and the vice president who cannot admit feelings',
        'She offers the chocolate in a way that is technically a threat',
        'He tries every trick in the book and she out-thinks him',
        'Their friends are a harem of people who also have crushes',
        'A war of pride with a very sweet ending'
      ]
    ]
  },
  "Overlord": {
    alt: ["overlord"],
    sets: [
      [
        'A game world where the protagonist is the final boss and stays there after the game ends',
        'He rules a tomb city like a company',
        'His companions are a genius Butler, a dragonborn and a lich',
        'Ainz, Albedo and a very comfortable throne',
        'The hero is an undead overlord who enjoys being a villain'
      ],
      [
        'The strongest character in the series is a skeleton mage from a MMO',
        'He decides to stay in the game world after the servers close',
        'He worries about how others see him, which is the joke',
        'Adventurer parties come to his cave and are politely annihilated',
        'The Sorcerer King and his family of oddballs'
      ]
    ]
  },
  "TENSURA": {
    alt: ["tensura", "tenseura"],
    sets: [
      [
        'A salaryman dies and is reborn as the most powerful slime in the world',
        'The hero has eaten a dangerous thing and is now a blue blob with a smile',
        'His best friend is a fierce demon lord who is also his student',
        'The story mixes kingdom building with dungeon crawling',
        'Rimuru Tempest and a very polite slime'
      ],
      [
        'A stabbed hero gets a second chance as a slime with a predator\'s mind',
        'He names himself after a great sage and starts collecting skills',
        'Everyone underestimates the cute blob',
        'The Demon Lord\'s guild is his first real base',
        'Rimuru, Shion and the Demon Lord of Tempest'
      ]
    ]
  },
  "The Daily Life of the Immortal King": {
    alt: ["daily life of the immortal king", "immortal king"],
    sets: [
      [
        'An overwhelmingly powerful cultivator enters high school and wants an ordinary life',
        'Wang Ling wears a paper talisman that helps suppress his spiritual power',
        'School, friends and supernatural threats keep disrupting his quiet routine',
        'Sun Rong becomes one of the most important people in his school life',
        'Wang Ling and the talisman that keeps his power in check'
      ],
      [
        'A cultivation prodigy tries to live like an ordinary student',
        'A paper charm helps control his nearly limitless spiritual power',
        'His classmate Sun Rong is drawn into the strange events around him',
        'He can overcome supernatural threats with almost no effort',
        'Wang Ling and a peaceful school life that never stays peaceful'
      ]
    ]
  },
  "Cyberpunk: Edgerunners": {
    alt: ["cyberpunk edgerunners", "edgerunners"],
    sets: [
      [
        'A street mercenary takes a suicidal job to become a full cyborg',
        'The hero is charming, reckless and dies early',
        'The city is a neon nightmare run by corporations',
        'Crunchyroll Anime of the Year in 2023',
        'The story is two seasons and both end in betrayal'
      ],
      [
        'The crew is a family that keeps losing people',
        'The music and the animation are the reason everyone watches it',
        'A merc on the edge takes one more job in Night City',
        'David, Lucy and the Night City afterdark',
        'David, Fiore, Maine and a very bad deal'
      ]
    ]
  },
  "Tokyo Ghoul": {
    alt: ["tokyo ghoul"],
    sets: [
      [
        'The story is about food, friendship and being a monster',
        'Ken Kaneki, Rize and the Quinque',
        'A college student becomes a half-human half-ghoul and cannot eat normal food',
        'The hero is kind, confused and gets pulled into the ghoul world',
        'The antagonist is a masked ghoul who studies humans'
      ],
      [
        'Every investigation is also a hunger problem',
        'Kaneki, the Quinque and a coffee shop',
        'A boy who survives a ghoul attack wakes up changed',
        'He is stronger than most ghouls but has to hide what he eats',
        'His new mentor is the most feared ghoul in the city'
      ]
    ]
  },
  "Fairy Tail": {
    alt: ["fairy tail"],
    sets: [
      [
        'A guild of mages who destroy everything they touch, called the most dangerous',
        'The hero is a happy, loud, destructive ice mage',
        'Natsu eats magic to power up and cannot be touched by normal fire',
        'The guild is a family that breaks apart and comes back',
        'Lucy, Natsu and the guild that is always in trouble'
      ],
      [
        'He has a stubborn dragon inside him',
        'The guild master is a tiny woman with a legendary personality',
        'The hero of the guild that rivals the Rulers of the East',
        'The Grand Magic Games are the arc everybody remembers',
        'Natsu, Gray, Erza and Fairy Tail'
      ]
    ]
  },
  "Bleach": {
    alt: ["bleach"],
    sets: [
      [
        'A high schooler sees a ghost and gets a job as a soul reaper',
        'The hero carries a huge sword and wears a black robe',
        'His teacher is a shinigami who eats sweets and pretends to be lazy',
        'The Hollows are the enemies and they are terrifying',
        'Ichigo, Rukia and the Soul Society'
      ],
      [
        'The hero\'s power is a sword that grows longer',
        'The story starts with a ghost he can barely see',
        'A substitute student becomes a substitute Soul Reaper',
        'The 13th division is a circus of weirdos',
        'Ichigo, Rukia and the Shinigami'
      ]
    ]
  },
  "Re:Zero - Starting Life in Another World": {
    alt: ["re zero", "rezero", "re:zero"],
    sets: [
      [
        'A teenager is pulled into another world and can restart his day when he dies',
        'The hero is cheeky, useless at first and then terrifyingly clever',
        'Each death costs him agony and he has to hide it',
        'A half-elf with golden eyes is the most important person in the story',
        'Subaru, Rem and the witch of time'
      ],
      [
        'A shut-in otaku is summoned to a fantasy world with a bunch of half-beasts',
        'He gets the ability to rewind his day',
        'He tries to be a hero with modern knowledge and fails brutally',
        'The story is about his guilt and the people who forgive him',
        'Subaru, the massacre arc and an ice spirit'
      ]
    ]
  },
  "Code Geass": {
    alt: ["code geass"],
    sets: [
      [
        'A prince gets the power to control anyone who looks him in the eye',
        'The hero is a manipulative teenager with a death wish',
        'He starts a rebellion against an empire that rules the world with a secret weapon',
        'Lelouch, C.C. and Zero',
        'The plot involves a huge Geass and a plan spanning decades'
      ],
      [
        'An exiled prince is given a power and a dead-man\'s contract',
        'The series ends with the rebellion and a very heavy choice',
        'He becomes the masked revolutionary Zero and pulls the strings',
        'His goal is to destroy the Emperor who took everything from him',
        'Lelouch, Suzaku and the Zero mask'
      ]
    ]
  },
  "JoJo's Bizarre Adventure": {
    alt: ["jojo", "jojo's bizarre adventure"],
    sets: [
      [
        'A story where every era has a new hero and the enemy stands up',
        'The hero is stubborn, loud and always the strangest person in the room',
        'There are creatures made of ice, gods made of blood and a golden armour',
        'Each part is a completely different genre but the same family',
        'Jojo, the Joestar family and a very strange adventure'
      ],
      [
        'The hero screams a battle cry and stands up strangely',
        'The style changes completely every time the story moves on',
        'There are supernatural beings called Stands',
        'A gentle boy in 1880s England fights a masked immortal',
        'Jojo, Dio, the stands and a very long family tree'
      ]
    ]
  },
  "My Dress-Up Darling": {
    alt: ["my dress-up darling", "dress up darling"],
    sets: [
      [
        'A cosplay-loving girl and a cool guy turn her hobby into a business',
        'The hero is bold, fearless and totally breaks the norm',
        'He is a rich heir who secretly loves her cosplay',
        'Their chemistry is the whole show',
        'Wakana, Gojo and the cosplay that grew into a company'
      ],
      [
        'A shut-in girl who sews cosplay meets the school golden boy',
        'She is comfortable in her own skin in a way nobody else is',
        'He is a punk on the outside and a nerd on the inside',
        'They start making costumes together and it becomes a business',
        'Wakana, Marin and the dressing room'
      ]
    ]
  },
  "Sword Art Online": {
    alt: ["sword art online", "sao"],
    sets: [
      [
        'A game where players are trapped and dying in it means really dying',
        'The hero is a nobody with a very rare skill',
        'There is a floor clearing that nobody understands',
        'The story has a real ending with real deaths',
        'Kirito, Asuna and a hundred floors'
      ],
      [
        'A VR game with no save button and a thousand players inside it',
        'The hero is a beta tester who is way too good',
        'The villain wants to be a god through the game',
        'Every NPC has a story worth hearing',
        'Kirito, Kayaba and the clearing of floor 100'
      ]
    ]
  },
  "Your Name": {
    alt: ["your name", "kimi no na wa"],
    sets: [
      [
        'They fall for each other without ever meeting properly',
        'The art is the most photographed in modern anime',
        'A small town and a Tokyo girl start swapping bodies',
        'Taki and Mitsuha, and the time that slips',
        'The story is about a comet, a shrine and a body that is not yours'
      ],
      [
        'Two teenagers who have never met keep waking up in each other\'s lives',
        'The comet comes back every thousand years',
        'The ending is the one everybody talks about',
        'A rural town, a Tokyo skyscraper and a body swap',
        'Mitsuha, Taki and the thread of time'
      ]
    ]
  },
  "Made in Abyss": {
    alt: ["made in abyss"],
    sets: [
      [
        'Two children dive into a giant hole and never stop going down',
        'The younger one is a robot with no memory of her past',
        'Every layer is more beautiful and more horrible than the last',
        'Crunchyroll Anime of the Year in 2018',
        'The show is beautiful and then it is not'
      ],
      [
        'The deeper they go, the more the world changes',
        'The story is about wonder and about what it costs',
        'The ending of the first season is famous',
        'A girl with a robot companion explores the deepest layers of the Abyss',
        'Riko, Reg and the layers of the Abyss'
      ]
    ]
  },
  "Devilman Crybaby": {
    alt: ["devilman crybaby", "devilman"],
    sets: [
      [
        'A gentle devil and a kind boy share a body',
        'The story is told in a style that is deliberately rough and fast',
        'It starts like a 70s supernatural drama and ends in a bloodbath',
        'Crunchyroll Anime of the Year in 2019',
        'Akira, Ryo and the end of the world'
      ],
      [
        'A manga artist and his friend merge with a demon and the world burns',
        'It is the most famous OVA ever and it is very short',
        'The last episode is one long night of horror',
        'The art imitates cheap 70s animation on purpose',
        'Devilman, Ryo and Rika'
      ]
    ]
  }
};
