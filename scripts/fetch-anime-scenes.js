/* Fetch curated famous anime key-visual scenes for Frame Shift.
   Each scene is stored locally in Assets/scenes/ with a manifest, so the game
   works offline and without hotlinking. Run: node scripts/fetch-anime-scenes.js */
const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, '..', 'Assets', 'scenes');
const MANIFEST = path.join(OUT_DIR, 'manifest.json');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

/* Curated list: iconic scenes / key visuals from famous anime. */
const SCENES = [
  { id: 'naruto', anime: 'Naruto', search: 'Naruto' },
  { id: 'one-piece', anime: 'One Piece', search: 'One Piece' },
  { id: 'attack-on-titan', anime: 'Attack on Titan', search: 'Attack on Titan' },
  { id: 'demon-slayer', anime: 'Demon Slayer', search: 'Demon Slayer: Kimetsu no Yaiba' },
  { id: 'jujutsu-kaisen', anime: 'Jujutsu Kaisen', search: 'Jujutsu Kaisen' },
  { id: 'fullmetal-alchemist', anime: 'Fullmetal Alchemist: Brotherhood', search: 'Fullmetal Alchemist: Brotherhood' },
  { id: 'death-note', anime: 'Death Note', search: 'Death Note' },
  { id: 'hunter-x-hunter', anime: 'Hunter x Hunter', search: 'Hunter x Hunter (2011)' },
  { id: 'bleach', anime: 'Bleach', search: 'Bleach' },
  { id: 'dragon-ball-z', anime: 'Dragon Ball Z', search: 'Dragon Ball Z' },
  { id: 'my-hero-academia', anime: 'My Hero Academia', search: 'Boku no Hero Academia' },
  { id: 'sword-art-online', anime: 'Sword Art Online', search: 'Sword Art Online' },
  { id: 'tokyo-ghoul', anime: 'Tokyo Ghoul', search: 'Tokyo Ghoul' },
  { id: 'chainsaw-man', anime: 'Chainsaw Man', search: 'Chainsaw Man' },
  { id: 'steins-gate', anime: 'Steins;Gate', search: 'Steins;Gate' },
  { id: 'fairy-tail', anime: 'Fairy Tail', search: 'Fairy Tail' }
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function aniList(search) {
  const query = 'query ($search: String) { Media(search: $search, type: ANIME) { id title { romaji english } bannerImage coverImage { extraLarge } } }';
  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'User-Agent': UA },
    body: JSON.stringify({ query, variables: { search } })
  });
  if (!res.ok) throw new Error('AniList HTTP ' + res.status);
  const data = await res.json();
  if (!data || !data.data || !data.data.Media) throw new Error('AniList returned no match');
  return data.data.Media;
}

function extFor(contentType, url) {
  const ct = String(contentType || '').toLowerCase();
  if (ct.includes('webp')) return '.webp';
  if (ct.includes('png')) return '.png';
  if (ct.includes('jpeg') || ct.includes('jpg')) return '.jpg';
  const m = String(url || '').match(/\.(jpe?g|png|webp)(?:\?|$)/i);
  return m ? '.' + m[1].toLowerCase().replace('jpeg', 'jpg') : '.jpg';
}

async function download(url) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': UA,
      'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Referer': 'https://anilist.co/'
    }
  });
  if (!res.ok) throw new Error('image HTTP ' + res.status);
  const type = res.headers.get('content-type') || '';
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 4000) throw new Error('image too small');
  return { buf, type, ext: extFor(type, url) };
}

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const items = [];
  const failed = [];
  for (const scene of SCENES) {
    try {
      const media = await aniList(scene.search);
      const remote = media.bannerImage || (media.coverImage && media.coverImage.extraLarge);
      if (!remote) throw new Error('no image');
      const dl = await download(remote);
      const file = scene.id + dl.ext;
      fs.writeFileSync(path.join(OUT_DIR, file), dl.buf);
      items.push({
        id: scene.id,
        anime: scene.anime,
        title: (media.title && (media.title.english || media.title.romaji)) || scene.anime,
        image: 'Assets/scenes/' + file,
        source: remote
      });
      console.log('OK  ' + scene.id + ' -> ' + file + ' (' + dl.buf.length + ' bytes)');
      await sleep(700);
    } catch (err) {
      failed.push(scene.id + ': ' + err.message);
      console.log('FAIL ' + scene.id + ' : ' + err.message);
    }
  }
  const manifest = {
    generated: new Date().toISOString(),
    count: items.length,
    note: 'Curated famous anime key visuals used by Frame Shift. Local files under Assets/scenes/.',
    items
  };
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2), 'utf8');
  console.log('\nDONE: ' + items.length + ' scenes, ' + failed.length + ' failed');
  if (failed.length) console.log('Failed: ' + failed.join(' | '));
})();
