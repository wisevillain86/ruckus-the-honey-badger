/**
 * RUCKUS THE HONEY BADGER — Comic-Book Speech Bubble Quip Banks
 * Context-aware funny, cocky, quirky honey-badger one-liners with cooldowns.
 */

const QUIP_BANKS = {
  stage_start: [
    'Honey badger don\'t knock!',
    'I hate snakes—let\'s roll!',
    'Who jacked the Golden Hive?!',
    'Snakes on my block? Not today!',
  ],
  bat_pickup: [
    'Batter up, bozos!',
    'Home run derby starts NOW!',
    'Aluminum therapy!',
    'Snake-whacking season!',
  ],
  pipe_pickup: [
    'Plumber\'s here to clear the drain!',
    'Free iron supplement!',
    'Heavy metal, baby!',
  ],
  honey_pickup: [
    'Ooh, that\'s the good stuff!',
    'Sweet justice!',
    'Fueling the badger!',
  ],
  hydrant_smash: [
    'Free street car wash!',
    'Cool off, chumps!',
    'Splash zone, baby!',
  ],
  combo: [
    'Didn\'t even scuff my sneakers!',
    'R-U-C-K-U-S! Spell it!',
    'Too fast for ya!',
    'Zero fear, 100% problem!',
    'Tell that snake I\'m coming!',
  ],
  overdrive: [
    'BRING THE RUCKUS!!',
    'ZERO FEAR MODE!!',
    'BADGER TIME!!',
    'I HATE SNAKES!!',
  ],
  hurt: [
    'Hey! Watch the hoodie!!',
    'You just scuffed my kicks!',
    'Is that all you got?!',
    'Ooh, bad move pal!',
  ],
  boss: [
    'Big jaw, tiny brain!',
    'I HATE SNAKES!!',
    'Cobra venom? Tastes like soda!',
    'Time to tie this snake in a pretzel!',
  ],
  wave_clear: [
    'Swept clean! Next block!',
    'Who else wants some?!',
    'Tell the Syndicate I\'m coming!',
    'Too easy!',
  ],
  perk_pick: [
    'Ooh, spicy upgrade!',
    'Now we\'re cooking!',
    'Syndicate\'s in REAL trouble now!',
  ],
};

const COMIC_SFX_WORDS = {
  bat:   ['BONK!', 'CRACK!', 'HOMERUN!', 'SMASH!'],
  pipe:  ['CLANG!', 'KRAKOW!', 'WHAM!', 'BASH!'],
  heavy: ['POW!', 'WHAM!', 'BAM!', 'BOOM!'],
};

const lastPicked = {};

export function pickQuip(category) {
  const list = QUIP_BANKS[category];
  if (!list || list.length === 0) return null;
  let idx = Math.floor(Math.random() * list.length);
  if (list.length > 1 && lastPicked[category] === idx) {
    idx = (idx + 1) % list.length;
  }
  lastPicked[category] = idx;
  return list[idx];
}

export function pickComicImpactWord(weaponType, heavy = false) {
  const pool = weaponType === 'steel_bat'
    ? COMIC_SFX_WORDS.bat
    : (weaponType === 'lead_pipe' ? COMIC_SFX_WORDS.pipe : (heavy ? COMIC_SFX_WORDS.heavy : null));
  if (!pool) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}
