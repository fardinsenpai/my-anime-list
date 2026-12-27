/* Build-time fetcher for Guess the Character.
   Fetches 100+ famous characters (name, anime, role, portrait) from AniList,
   downloads the portraits locally and writes Assets/characters/characters.json
   so the game never has to hit the network for a round. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'Assets', 'characters');
const OUT_JSON = path.join(OUT_DIR, 'characters.json');
const ANIME = [
  'Naruto', 'One Piece', 'Jujutsu Kaisen', 'Demon Slayer', 'Attack on Titan',
  'Death Note', 'Hunter X Hunter', 'Fullmetal Alchemist Brotherhood', 'Chainsaw Man',
  'Solo Leveling', 'Blue Lock', 'Spy X Family', 'My Hero Academia', 'Tokyo Revengers',
  'One-Punch Man', 'Haikyuu!!', 'Sword Art Online', 'Mob Psycho 100',
  "Frieren Beyond Journey's End", 'Vinland Saga', 'Code Geass', 'Black Clover',
  'My Dress-Up Darling', 'Fire Force', 'Overlord', 'Dandadan', 'Horimiya',
  'Kaguya Sama - Love Is War', 'Dr.Stone', 'Classroom of the Elite',
  'Dragon Ball Z', 'Bleach', 'Steins;Gate', 'Re:Zero', 'Violet Evergarden',
  'Your Lie in April', 'Clannad', 'Fate Stay Night', 'Akame ga Kill', 'Noragami'
];

async function gql(query, variables) {
  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables })
  });
  if (!res.ok) throw new Error('AniList ' + res.status + ' ' + (await res.text()).slice(0, 200));
  return res.json();
}

async function fetchChunk(names) {
  const fields = names.map((name, i) =>
    'm' + i + ': Media(search: ' + JSON.stringify(name) + ', type: ANIME) {' +
    'id title { english romaji } characters(perPage: 10, sort: [ROLE, RELEVANCE]) {' +
    'edges { role node { id name { full } image { large } } } } }'
  ).join('\n');
  const json = await gql('query {\n' + fields + '\n}');
  const out = [];
  names.forEach((name, i) => {
    const media = json && json.data && json.data['m' + i];
    if (!media || !media.characters) return;
    const anime = (media.title && (media.title.english || media.title.romaji)) || name;
    (media.characters.edges || []).forEach((e) => {
      const n = e.node;
      if (!n || !n.image || !n.image.large || !n.name || !n.name.full) return;
      out.push({ id: n.id, name: n.name.full, anime, role: e.role || '', url: n.image.large });
    });
  });
  return out;
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))
  ]);
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const all = [];
  const seen = new Set();
  for (let i = 0; i < ANIME.length; i += 8) {
    const chunk = ANIME.slice(i, i + 8);
    try {
      const rows = await fetchChunk(chunk);
      rows.forEach((r) => {
        const key = String(r.name).toLowerCase();
        if (seen.has(key)) return;
        // skip very minor cast entries only when we already have a lot from this show
        seen.add(key);
        all.push(r);
      });
      console.log('fetched', i + chunk.length, '/', ANIME.length, 'characters:', all.length);
    } catch (e) {
      console.warn('chunk failed', chunk[0], e.message);
    }
  }

  // Prefer main / supporting characters, keep up to ~150
  const ranked = all.filter((r) => r.role === 'MAIN' || r.role === 'SUPPORTING' || !r.role);
  const picked = (ranked.length >= 100 ? ranked : all).slice(0, 160);

  const items = [];
  let n = 0;
  for (const item of picked) {
    n++;
    const ext = (item.url.split('?')[0].match(/\.(png|jpe?g|webp|gif)$/i) || ['.png'])[0].toLowerCase();
    const file = 'c' + item.id + ext;
    const dest = path.join(OUT_DIR, file);
    try {
      let ok = false;
      try { await fs.access(dest); ok = true; } catch (e) {}
      if (!ok) {
        const res = await withTimeout(fetch(item.url, { headers: { 'User-Agent': 'Mozilla/5.0' } }), 25000);
        if (!res.ok) throw new Error('image ' + res.status);
        const buf = Buffer.from(await res.arrayBuffer());
        await fs.writeFile(dest, buf);
      }
      items.push({ name: item.name, anime: item.anime, role: item.role || '', img: 'Assets/characters/' + file });
    } catch (e) {
      // keep the character with its remote URL if the local download failed
      items.push({ name: item.name, anime: item.anime, role: item.role || '', img: item.url });
      console.warn('image failed', item.name, e.message);
    }
    if (n % 10 === 0) console.log('processed', n, '/', picked.length);
  }

  await fs.writeFile(OUT_JSON, JSON.stringify({ version: 1, count: items.length, characters: items }, null, 1));
  console.log('wrote', OUT_JSON, 'with', items.length, 'characters');
}

main().catch((e) => { console.error(e); process.exit(1); });
