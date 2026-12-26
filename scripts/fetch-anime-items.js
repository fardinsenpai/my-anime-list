/* Fetches real anime item artwork into Assets/items/ and writes manifest.json.
   Run: node scripts/fetch-anime-items.js
   Sources are Fandom wiki page thumbnails (real PNG/JPG/WebP images, never SVG). */
'use strict';
const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, '..', 'Assets', 'items');
const MANIFEST = path.join(OUT_DIR, 'manifest.json');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

/* The first 40 are the priority "iconic" picks, then the rest expand the pool. */
const ITEMS = [
  // ── 40 iconic items ─────────────────────────────────────────────
  ['kunai', 'Kunai', 'Naruto', 'naruto', ['Kunai']],
  ['shuriken', 'Shuriken', 'Naruto', 'naruto', ['Shuriken']],
  ['forehead-protector', 'Forehead Protector', 'Naruto', 'naruto', ['Forehead Protector']],
  ['substitution-log', 'Substitution Log', 'Naruto', 'naruto', ['Substitution Technique', 'Substitute Technique', 'Body Replacement Technique']],
  ['ninja-scroll', 'Ninja Scroll', 'Naruto', 'naruto', ['Scroll']],
  ['explosive-tag', 'Explosive Tag', 'Naruto', 'naruto', ['Explosive Tag', 'Paper Bomb']],
  ['senbon', 'Senbon', 'Naruto', 'naruto', ['Senbon']],
  ['akatsuki-cloak', 'Akatsuki Cloak', 'Naruto', 'naruto', ['Akatsuki']],
  ['rinnegan-eye', 'Rinnegan Eye', 'Naruto', 'naruto', ['Rinnegan']],
  ['byakugan-eye', 'Byakugan Eye', 'Naruto', 'naruto', ['Byakugan']],
  ['straw-hat', 'Straw Hat', 'One Piece', 'onepiece', ['Straw Hat']],
  ['devil-fruit', 'Devil Fruit', 'One Piece', 'onepiece', ['Devil Fruit']],
  ['log-pose', 'Log Pose', 'One Piece', 'onepiece', ['Log Pose']],
  ['transponder-snail', 'Transponder Snail', 'One Piece', 'onepiece', ['Den Den Mushi']],
  ['poneglyph', 'Poneglyph', 'One Piece', 'onepiece', ['Poneglyph']],
  ['vivre-card', 'Vivre Card', 'One Piece', 'onepiece', ['Vivre Card']],
  ['clima-tact', 'Clima-Tact', 'One Piece', 'onepiece', ['Clima-Tact']],
  ['nichirin-sword', 'Nichirin Sword', 'Demon Slayer', 'kimetsu-no-yaiba', ['Nichirin Sword', 'Bright Red Nichirin Sword']],
  ['hanafuda-earrings', 'Hanafuda Earrings', 'Demon Slayer', 'kimetsu-no-yaiba', ['Hanafuda Earrings', 'Tanjiro Kamado']],
  ['bamboo-muzzle', 'Bamboo Muzzle', 'Demon Slayer', 'kimetsu-no-yaiba', ['Bamboo Muzzle', 'Nezuko Kamado']],
  ['demon-slayer-uniform', 'Demon Slayer Uniform', 'Demon Slayer', 'kimetsu-no-yaiba', ['Demon Slayer Uniform']],
  ['kasugai-crow', 'Kasugai Crow', 'Demon Slayer', 'kimetsu-no-yaiba', ['Kasugai Crow']],
  ['odm-gear', 'ODM Gear', 'Attack on Titan', 'attackontitan', ['Omni-Directional Mobility Gear', 'Omni-directional mobility gear (Anime)']],
  ['survey-corps-cape', 'Survey Corps Cape', 'Attack on Titan', 'attackontitan', ['Survey Corps']],
  ['thunder-spear', 'Thunder Spear', 'Attack on Titan', 'attackontitan', ['Thunder Spear']],
  ['basement-key', 'Basement Key', 'Attack on Titan', 'attackontitan', ['Basement Key', 'Key']],
  ['sukuna-finger', 'Sukuna\'s Finger', 'Jujutsu Kaisen', 'jujutsu-kaisen', ['Ryomen Sukuna\'s Fingers', 'Sukuna\'s Finger']],
  ['gojo-blindfold', 'Gojo\'s Blindfold', 'Jujutsu Kaisen', 'jujutsu-kaisen', ['Blindfold', 'Satoru Gojo']],
  ['prison-realm', 'Prison Realm', 'Jujutsu Kaisen', 'jujutsu-kaisen', ['Prison Realm']],
  ['hunter-license', 'Hunter License', 'Hunter x Hunter', 'hunterxhunter', ['Hunter License']],
  ['gon-fishing-rod', 'Gon\'s Fishing Rod', 'Hunter x Hunter', 'hunterxhunter', ['Fishing Rod']],
  ['killua-yoyo', 'Killua\'s Yo-Yo', 'Hunter x Hunter', 'hunterxhunter', ['Yo-Yo']],
  ['dragon-ball', 'Dragon Ball', 'Dragon Ball', 'dragonball', ['Dragon Ball (object)']],
  ['senzu-bean', 'Senzu Bean', 'Dragon Ball', 'dragonball', ['Senzu Bean']],
  ['scouter', 'Scouter', 'Dragon Ball', 'dragonball', ['Scouter']],
  ['philosophers-stone', 'Philosopher\'s Stone', 'Fullmetal Alchemist', 'fma', ['Philosopher\'s Stone']],
  ['death-note', 'Death Note', 'Death Note', 'deathnote', ['Death Note (object)']],
  ['zanpakuto', 'Zanpakuto', 'Bleach', 'bleach', ['Zanpakutō']],
  ['sharingan-eye', 'Sharingan Eye', 'Naruto', 'naruto', ['Sharingan']],
  ['seal-scroll', 'Seal Scroll', 'Naruto', 'naruto', ['Scroll of Seals', 'Scroll']],

  // ── extra curated items ─────────────────────────────────────────
  ['flying-thunder-kunai', 'Flying Thunder Kunai', 'Naruto', 'naruto', ['Flying Thunder God Kunai', 'Flying Thunder God Technique']],
  ['samehada', 'Samehada', 'Naruto', 'naruto', ['Samehada']],
  ['kubikiribocho', 'Executioner\'s Blade', 'Naruto', 'naruto', ['Kubikiribōchō']],
  ['gunbai', 'Gunbai Fan', 'Naruto', 'naruto', ['Gunbai']],
  ['hokage-hat', 'Hokage Hat', 'Naruto', 'naruto', ['Hokage']],
  ['ichiraku-ramen', 'Ichiraku Ramen', 'Naruto', 'naruto', ['Ichiraku Ramen']],
  ['bingo-book', 'Bingo Book', 'Naruto', 'naruto', ['Bingo Book']],
  ['asuma-blades', 'Chakra Blades', 'Naruto', 'naruto', ['Chakra Blade']],
  ['tailed-beast-chakra', 'Tailed Beast Cloak', 'Naruto', 'naruto', ['Nine-Tails Chakra Mode']],
  ['enma-sword', 'Enma', 'One Piece', 'onepiece', ['Enma']],
  ['sandai-kitetsu', 'Sandai Kitetsu', 'One Piece', 'onepiece', ['Sandai Kitetsu']],
  ['wado-ichimonji', 'Wado Ichimonji', 'One Piece', 'onepiece', ['Wado Ichimonji']],
  ['kabuto-slash', 'Kabuto', 'One Piece', 'onepiece', ['Kabuto (Weapon)']],
  ['soul-solid', 'Soul Solid', 'One Piece', 'onepiece', ['Soul Solid']],
  ['jolly-roger', 'Straw Hat Jolly Roger', 'One Piece', 'onepiece', ['Straw Hat Pirates']],
  ['wanted-poster', 'Wanted Poster', 'One Piece', 'onepiece', ['Wanted Poster']],
  ['seastone', 'Sea Prism Stone', 'One Piece', 'onepiece', ['Seastone']],
  ['eternal-pose', 'Eternal Pose', 'One Piece', 'onepiece', ['Eternal Pose']],
  ['mera-mera-fruit', 'Flame-Flame Fruit', 'One Piece', 'onepiece', ['Mera Mera no Mi']],
  ['wisteria-flower', 'Wisteria Flower', 'Demon Slayer', 'kimetsu-no-yaiba', ['Wisteria']],
  ['nezuko-box', 'Nezuko\'s Box', 'Demon Slayer', 'kimetsu-no-yaiba', ['Nezuko\'s Box']],
  ['boar-mask', 'Boar Mask', 'Demon Slayer', 'kimetsu-no-yaiba', ['Boar Mask', 'Inosuke Hashibira']],
  ['tengu-mask', 'Tengu Mask', 'Demon Slayer', 'kimetsu-no-yaiba', ['Tengu Mask', 'Sakonji Urokodaki']],
  ['kasugai-sparrow', 'Kasugai Sparrow', 'Demon Slayer', 'kimetsu-no-yaiba', ['Chuntaro']],
  ['ultrahard-blade', 'Ultrahard Steel Blade', 'Attack on Titan', 'attackontitan', ['Ultrahard Steel']],
  ['titan-serum', 'Titan Serum', 'Attack on Titan', 'attackontitan', ['Titan Injection', 'Titan Serum']],
  ['playful-cloud', 'Playful Cloud', 'Jujutsu Kaisen', 'jujutsu-kaisen', ['Playful Cloud']],
  ['inverted-spear', 'Inverted Spear of Heaven', 'Jujutsu Kaisen', 'jujutsu-kaisen', ['Inverted Spear of Heaven']],
  ['black-rope', 'Black Rope', 'Jujutsu Kaisen', 'jujutsu-kaisen', ['Black Rope']],
  ['slaughter-demon', 'Slaughter Demon', 'Jujutsu Kaisen', 'jujutsu-kaisen', ['Slaughter Demon']],
  ['yuta-ring', 'Yuta\'s Ring', 'Jujutsu Kaisen', 'jujutsu-kaisen', ['Yuta Okkotsu']],
  ['kurapika-chain', 'Kurapika\'s Chains', 'Hunter x Hunter', 'hunterxhunter', ['Dowsing Chain', 'Chain Jail']],
  ['hisoka-cards', 'Hisoka\'s Cards', 'Hunter x Hunter', 'hunterxhunter', ['Playing Cards', 'Hisoka Morow']],
  ['skill-hunter', 'Skill Hunter', 'Hunter x Hunter', 'hunterxhunter', ['Skill Hunter']],
  ['greed-island', 'Greed Island Card', 'Hunter x Hunter', 'hunterxhunter', ['Greed Island']],
  ['power-pole', 'Power Pole', 'Dragon Ball', 'dragonball', ['Power Pole']],
  ['dragon-radar', 'Dragon Radar', 'Dragon Ball', 'dragonball', ['Dragon Radar']],
  ['capsule', 'Capsule', 'Dragon Ball', 'dragonball', ['Capsule']],
  ['potara', 'Potara Earring', 'Dragon Ball', 'dragonball', ['Potara']],
  ['saiyan-armor', 'Saiyan Armor', 'Dragon Ball', 'dragonball', ['Saiyan Armor']],
  ['goku-gi', 'Goku\'s Gi', 'Dragon Ball', 'dragonball', ['Gi']],
  ['deku-mask', 'Deku\'s Mask', 'My Hero Academia', 'myheroacademia', ['Izuku Midoriya\'s Mask', 'Izuku Midoriya']],
  ['capture-weapon', 'Capture Weapon', 'My Hero Academia', 'myheroacademia', ['Capture Weapon']],
  ['explosion-gauntlets', 'Explosion Gauntlets', 'My Hero Academia', 'myheroacademia', ['Katsuki Bakugo\'s Gauntlets', 'Katsuki Bakugo']],
  ['hero-notebook', 'Hero Notebook', 'My Hero Academia', 'myheroacademia', ['Hero Analysis for the Future']],
  ['ua-uniform', 'U.A. Uniform', 'My Hero Academia', 'myheroacademia', ['U.A. High School Uniform', 'U.A. High School']],
  ['all-might-costume', 'All Might Costume', 'My Hero Academia', 'myheroacademia', ['All Might']],
  ['automail', 'Automail', 'Fullmetal Alchemist', 'fma', ['Automail']],
  ['state-watch', 'State Alchemist Watch', 'Fullmetal Alchemist', 'fma', ['State Alchemist', 'Pocket Watch']],
  ['ouroboros', 'Ouroboros', 'Fullmetal Alchemist', 'fma', ['Ouroboros']],
  ['flame-gloves', 'Flame Alchemy Gloves', 'Fullmetal Alchemist', 'fma', ['Flame Alchemy']],
  ['red-stone', 'Red Stone', 'Fullmetal Alchemist', 'fma', ['Red Stone']],
  ['shinigami-apple', 'Shinigami Apple', 'Death Note', 'deathnote', ['Apple']],
  ['shinigami-eyes', 'Shinigami Eyes', 'Death Note', 'deathnote', ['Shinigami Eyes']],
  ['nervegear', 'NerveGear', 'Sword Art Online', 'swordartonline', ['NerveGear']],
  ['elucidator', 'Elucidator', 'Sword Art Online', 'swordartonline', ['Elucidator']],
  ['dark-repulser', 'Dark Repulser', 'Sword Art Online', 'swordartonline', ['Dark Repulser']],
  ['lambent-light', 'Lambent Light', 'Sword Art Online', 'swordartonline', ['Lambent Light']],
  ['teleport-crystal', 'Teleport Crystal', 'Sword Art Online', 'swordartonline', ['Teleport Crystal']],
  ['blue-rose-sword', 'Blue Rose Sword', 'Sword Art Online', 'swordartonline', ['Blue Rose Sword']],
  ['natsu-scarf', 'Natsu\'s Scarf', 'Fairy Tail', 'fairytail', ['Scarf']],
  ['celestial-keys', 'Celestial Spirit Keys', 'Fairy Tail', 'fairytail', ['Celestial Spirit Keys', 'Gate Keys']],
  ['guild-mark', 'Fairy Tail Guild Mark', 'Fairy Tail', 'fairytail', ['Guild Mark']],
  ['transformation-brooch', 'Transformation Brooch', 'Sailor Moon', 'sailormoon', ['Transformation Brooch']],
  ['moon-stick', 'Moon Stick', 'Sailor Moon', 'sailormoon', ['Moon Stick']],
  ['moon-tiara', 'Moon Tiara', 'Sailor Moon', 'sailormoon', ['Tiara']],
  ['star-seed', 'Star Seed', 'Sailor Moon', 'sailormoon', ['Star Seed']],
  ['silver-crystal', 'Silver Crystal', 'Sailor Moon', 'sailormoon', ['Silver Crystal']],
  ['cosmic-compact', 'Cosmic Heart Compact', 'Sailor Moon', 'sailormoon', ['Cosmic Heart Compact']],
  ['clow-cards', 'Clow Cards', 'Cardcaptor Sakura', 'ccsakura', ['Clow Cards']],
  ['sealing-wand', 'Sealing Wand', 'Cardcaptor Sakura', 'ccsakura', ['Sealing Wand']],
  ['star-wand', 'Star Wand', 'Cardcaptor Sakura', 'ccsakura', ['Star Wand']],
  ['sakura-cards', 'Sakura Cards', 'Cardcaptor Sakura', 'ccsakura', ['Sakura Cards']],
  ['shikon-jewel', 'Shikon Jewel', 'Inuyasha', 'inuyasha', ['Shikon no Tama']],
  ['bone-eaters-well', 'Bone Eater\'s Well', 'Inuyasha', 'inuyasha', ['Bone Eater\'s Well']],
  ['hiraikotsu', 'Hiraikotsu', 'Inuyasha', 'inuyasha', ['Hiraikotsu']],
  ['kikyo-bow', 'Kikyo\'s Bow', 'Inuyasha', 'inuyasha', ['Bow']],
  ['spirit-detective-badge', 'Spirit Detective Badge', 'Yu Yu Hakusho', 'yuyuhakusho', ['Spirit Detective']],
  ['rose-whip', 'Rose Whip', 'Yu Yu Hakusho', 'yuyuhakusho', ['Rose Whip']],
  ['spirit-sword', 'Spirit Sword', 'Yu Yu Hakusho', 'yuyuhakusho', ['Spirit Sword']],
  ['jagan-eye', 'Jagan Eye', 'Yu Yu Hakusho', 'yuyuhakusho', ['Jagan Eye']],
  ['substitute-badge', 'Substitute Shinigami Badge', 'Bleach', 'bleach', ['Substitute Shinigami Badge']],
  ['hollow-mask', 'Hollow Mask', 'Bleach', 'bleach', ['Hollow Mask']],
  ['soul-candy', 'Soul Candy', 'Bleach', 'bleach', ['Soul Candy']],
  ['chappy', 'Chappy', 'Bleach', 'bleach', ['Chappy']],
  ['zangetsu', 'Zangetsu', 'Bleach', 'bleach', ['Zangetsu']],
  ['hogyoku', 'Hogyoku', 'Bleach', 'bleach', ['Hōgyoku']],
  ['saitama-cape', 'Saitama\'s Cape', 'One Punch Man', 'onepunchman', ['Cape']],
  ['saitama-gloves', 'Saitama\'s Gloves', 'One Punch Man', 'onepunchman', ['Gloves']],
  ['monster-cell', 'Monster Cell', 'One Punch Man', 'onepunchman', ['Monster Cell']],
  ['genos-core', 'Genos\' Core', 'One Punch Man', 'onepunchman', ['Core']],
  ['hero-association', 'Hero Association', 'One Punch Man', 'onepunchman', ['Hero Association']],
  ['pochita', 'Pochita', 'Chainsaw Man', 'chainsaw-man', ['Pochita']],
  ['fox-devil', 'Fox Devil', 'Chainsaw Man', 'chainsaw-man', ['Fox Devil']],
  ['power-horns', 'Power\'s Horns', 'Chainsaw Man', 'chainsaw-man', ['Power']],
  ['kaneki-mask', 'Kaneki\'s Mask', 'Tokyo Ghoul', 'tokyoghoul', ['Kaneki\'s Mask']],
  ['quinque', 'Quinque', 'Tokyo Ghoul', 'tokyoghoul', ['Quinque']],
  ['kagune', 'Kagune', 'Tokyo Ghoul', 'tokyoghoul', ['Kagune']],
  ['rc-cells', 'RC Cells', 'Tokyo Ghoul', 'tokyoghoul', ['Rc Cells']],
  ['kaneki-eyepatch', 'Kaneki\'s Eyepatch', 'Tokyo Ghoul', 'tokyoghoul', ['Eyepatch']],
  ['anteiku-coffee', 'Anteiku Coffee', 'Tokyo Ghoul', 'tokyoghoul', ['Anteiku']],
  ['beako-gospel', 'Beatrice\'s Gospel', 'Re:Zero', 'rezero', ['Gospel']],
  ['magic-crystal', 'Magic Crystal', 'Re:Zero', 'rezero', ['Crystal']],
  ['puck-crystal', 'Puck\'s Crystal', 'Re:Zero', 'rezero', ['Puck']],
  ['emilia-ornament', 'Emilia\'s Ornament', 'Re:Zero', 'rezero', ['Emilia']],
  ['phone-microwave', 'Phone Microwave', 'Steins;Gate', 'steins-gate', ['Phone Microwave']],
  ['ibn-5100', 'IBN 5100', 'Steins;Gate', 'steins-gate', ['IBN 5100']],
  ['divergence-meter', 'Divergence Meter', 'Steins;Gate', 'steins-gate', ['Divergence Meter']],
  ['time-machine', 'Time Machine', 'Steins;Gate', 'steins-gate', ['Time Machine']],
  ['metal-upa', 'Metal Upa', 'Steins;Gate', 'steins-gate', ['Upa']],
  ['lake-toya', 'Lake Toya', 'Gintama', 'gintama', ['Lake Toya']],
  ['shinpachi-glasses', 'Shinpachi\'s Glasses', 'Gintama', 'gintama', ['Glasses']],
  ['kagura-umbrella', 'Kagura\'s Umbrella', 'Gintama', 'gintama', ['Umbrella']],
  ['justaway', 'Justaway', 'Gintama', 'gintama', ['Justaway']],
  ['gintoki-kimono', 'Gintoki\'s Kimono', 'Gintama', 'gintama', ['Kimono']],
  ['millennium-puzzle', 'Millennium Puzzle', 'Yu-Gi-Oh!', 'yugioh', ['Millennium Puzzle']],
  ['duel-disk', 'Duel Disk', 'Yu-Gi-Oh!', 'yugioh', ['Duel Disk']],
  ['millennium-items', 'Millennium Items', 'Yu-Gi-Oh!', 'yugioh', ['Millennium Items']],
  ['blue-eyes-card', 'Blue-Eyes White Dragon', 'Yu-Gi-Oh!', 'yugioh', ['Blue-Eyes White Dragon']],
  ['dark-magician-card', 'Dark Magician', 'Yu-Gi-Oh!', 'yugioh', ['Dark Magician']],
  ['exodia-cards', 'Exodia', 'Yu-Gi-Oh!', 'yugioh', ['Exodia']],
  ['poke-ball', 'Poké Ball', 'Pokémon', 'pokemon', ['Poké Ball']],
  ['great-ball', 'Great Ball', 'Pokémon', 'pokemon', ['Great Ball']],
  ['master-ball', 'Master Ball', 'Pokémon', 'pokemon', ['Master Ball']],
  ['pokedex', 'Pokédex', 'Pokémon', 'pokemon', ['Pokédex']],
  ['gym-badge', 'Gym Badge', 'Pokémon', 'pokemon', ['Gym Badge']],
  ['pokemon-egg', 'Pokémon Egg', 'Pokémon', 'pokemon', ['Pokémon Egg']],
  ['potion', 'Potion', 'Pokémon', 'pokemon', ['Potion']],
  ['digivice', 'Digivice', 'Digimon', 'digimon', ['Digivice']],
  ['digi-egg', 'Digi-Egg', 'Digimon', 'digimon', ['Digi-Egg']],
  ['crest-of-courage', 'Crest of Courage', 'Digimon', 'digimon', ['Crest of Courage']],
  ['crest-of-friendship', 'Crest of Friendship', 'Digimon', 'digimon', ['Crest of Friendship']],
  ['goggle-hat', 'Tai\'s Goggles', 'Digimon', 'digimon', ['Goggles']]
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept': 'application/json,text/plain,*/*', 'Accept-Language': 'en-US,en;q=0.9' } });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}

function pickThumb(pages) {
  if (!pages) return null;
  const list = Array.isArray(pages) ? pages : Object.values(pages);
  for (const p of list) {
    const src = p && p.thumbnail && p.thumbnail.source;
    if (!src) continue;
    if (/\.svg(\/|\?|$)/i.test(src)) continue;
    if (/\.gif(\/|\?|$)/i.test(src)) continue;
    return { title: p.title || '', src: src, index: p.index || 99 };
  }
  return null;
}

async function lookup(wiki, query, search) {
  const base = 'https://' + wiki + '.fandom.com/api.php';
  if (!search) {
    const url = base + '?action=query&titles=' + encodeURIComponent(query) +
      '&prop=pageimages&format=json&pithumbsize=400&redirects=1';
    const j = await getJson(url);
    return pickThumb(j && j.query && j.query.pages);
  }
  const url = base + '?action=query&generator=search&gsrsearch=' + encodeURIComponent(query) +
    '&gsrlimit=5&prop=pageimages&format=json&pithumbsize=400';
  const j = await getJson(url);
  const pages = j && j.query && j.query.pages ? Object.values(j.query.pages) : [];
  pages.sort((a, b) => (a.index || 99) - (b.index || 99));
  return pickThumb(pages);
}

async function fetchBinary(url, referer) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': UA,
      'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Referer': referer || 'https://www.fandom.com/',
      'Sec-Fetch-Dest': 'image',
      'Sec-Fetch-Mode': 'no-cors',
      'Sec-Fetch-Site': 'cross-site'
    }
  });
  if (!res.ok) throw new Error('image HTTP ' + res.status);
  const type = String(res.headers.get('content-type') || '').toLowerCase();
  if (type.includes('svg')) throw new Error('svg rejected');
  if (type && !type.startsWith('image/')) throw new Error('not an image: ' + type);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 500) throw new Error('tiny image');
  return { buf, type };
}

function extFor(type, url) {
  if (type.includes('png')) return 'png';
  if (type.includes('webp')) return 'webp';
  if (type.includes('gif')) return 'gif';
  if (type.includes('jpeg') || type.includes('jpg')) return 'jpg';
  const m = url.split('?')[0].match(/\.(png|jpe?g|webp)$/i);
  if (m) return m[1].toLowerCase() === 'jpeg' ? 'jpg' : m[1].toLowerCase();
  return 'jpg';
}

async function resolveItem(item) {
  const [id, name, anime, wiki, queries] = item;
  for (const q of queries) {
    try {
      let hit = await lookup(wiki, q, false);
      if (!hit) hit = await lookup(wiki, q, true);
      if (!hit) continue;
      const bin = await fetchBinary(hit.src, 'https://' + wiki + '.fandom.com/');
      const ext = extFor(bin.type, hit.src);
      const file = id + '.' + ext;
      await fs.promises.writeFile(path.join(OUT_DIR, file), bin.buf);
      return { id, name, anime, image: 'Assets/items/' + file, source: hit.src, page: hit.title };
    } catch (e) {
      // try the next query
    }
  }
  return null;
}

async function main() {
  await fs.promises.mkdir(OUT_DIR, { recursive: true });
  // clean old manifest so stale references never linger
  for (const f of await fs.promises.readdir(OUT_DIR)) {
    if (/\.(png|jpe?g|webp|gif|svg)$/i.test(f)) {
      await fs.promises.unlink(path.join(OUT_DIR, f)).catch(() => {});
    }
  }
  const items = [];
  const failed = [];
  let done = 0;
  for (const item of ITEMS) {
    done++;
    let result = null;
    try { result = await resolveItem(item); } catch (e) {}
    if (result) {
      items.push(result);
      console.log('[' + done + '/' + ITEMS.length + '] OK  ' + item[0] + ' -> ' + result.image);
    } else {
      failed.push(item[0] + ' (' + item[2] + ')');
      console.log('[' + done + '/' + ITEMS.length + '] --  ' + item[0] + ' FAILED');
    }
    await sleep(120);
  }
  const manifest = {
    generated: new Date().toISOString(),
    count: items.length,
    note: 'Real anime item artwork fetched from Fandom wiki thumbnails. No SVGs.',
    items: items
  };
  await fs.promises.writeFile(MANIFEST, JSON.stringify(manifest, null, 2), 'utf8');
  console.log('\nDONE: ' + items.length + ' images, ' + failed.length + ' failed');
  if (failed.length) console.log('Failed: ' + failed.join(', '));
}

main().catch((e) => { console.error(e); process.exit(1); });
