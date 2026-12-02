/**
 * RUCKUS THE HONEY BADGER — Roguelite "Street Mutation Deck" (12 Creative Perks + 3 Rarities)
 * Pick 1 of 3 stackable street mutations every 2 waves to craft wild combat builds!
 */

export const PERK_RARITIES = {
  STREET: { label: 'STREET', color: '#72e8ff', bg: 'rgba(18, 44, 62, 0.94)' },
  GOLD:   { label: 'GOLD',   color: '#ffd166', bg: 'rgba(54, 38, 14, 0.94)' },
  MYTHIC: { label: 'MYTHIC', color: '#ff3b6b', bg: 'rgba(64, 14, 34, 0.96)' },
};

export const PERK_POOL = [
  {
    id: 'chain_lightning',
    name: 'HIGH-VOLTAGE ARC',
    icon: '⚡',
    rarity: 'GOLD',
    tag: 'CROWD CONTROL',
    desc: 'Every melee & weapon hit arcs jagged lightning to 2 nearby enemies for 55% splash damage.',
    maxStacks: 2,
  },
  {
    id: 'bullet_time',
    name: 'ZERO FEAR CHRONO',
    icon: '⏱️',
    rarity: 'MYTHIC',
    tag: 'TIME WARP',
    desc: 'Zero Fear Overdrive slows ALL enemies & bottles to 42% speed while Ruckus moves at 100%!',
    maxStacks: 1,
  },
  {
    id: 'shadow_clone',
    name: 'CRIMSON AFTERIMAGE',
    icon: '👥',
    rarity: 'GOLD',
    tag: 'ECHO STRIKE',
    desc: 'Dash Tackle & Heavy Kicks leave glowing crimson Ruckus clones that strike a second time.',
    maxStacks: 2,
  },
  {
    id: 'vampiric_honey',
    name: 'VAMPIRIC HONEY',
    icon: '🍯',
    rarity: 'STREET',
    tag: 'SUSTAIN',
    desc: 'Every 4th combo hit siphons +8 HP with golden sparks. Instant +20 HP on pickup.',
    maxStacks: 3,
    onAcquire(player) {
      player.heal(20);
    },
  },
  {
    id: 'bowling_knockback',
    name: 'DEMOLITION BOWLER',
    icon: '💥',
    rarity: 'GOLD',
    tag: 'PHYSICS',
    desc: 'Heavy hits launch enemies like bowling balls—colliding into other enemies for +22 impact DMG!',
    maxStacks: 2,
  },
  {
    id: 'inferno_knuckles',
    name: 'INFERNO KNUCKLES',
    icon: '🔥',
    rarity: 'STREET',
    tag: 'DAMAGE OVER TIME',
    desc: 'Every strike ignites enemies in flames, burning them for 18 bonus damage over 3 seconds.',
    maxStacks: 3,
  },
  {
    id: 'thorns_counter',
    name: 'IRON SKIN COUNTER',
    icon: '🛡️',
    rarity: 'STREET',
    tag: 'DEFENSE',
    desc: 'Blocking or taking a hit blasts nearby enemies with a shockwave & grants +15% Zero Fear.',
    maxStacks: 2,
  },
  {
    id: 'titanium_arsenal',
    name: 'TITANIUM ARSENAL',
    icon: '🏏',
    rarity: 'GOLD',
    tag: 'WEAPONS',
    desc: 'Weapons deal +12 bonus DMG & last +8 extra hits. Drops a fresh Steel Bat right in your hand!',
    maxStacks: 2,
    onAcquire(player) {
      player.equipWeapon('steel_bat');
      if (player.weapon) {
        player.weapon.uses += 8;
        player.weapon.maxUses += 8;
      }
    },
  },
  {
    id: 'cyclone_uppercut',
    name: 'CYCLONE UPPERCUT',
    icon: '🌪️',
    rarity: 'GOLD',
    tag: 'LAUNCHER',
    desc: 'Uppercuts unleash a vacuum shockwave that pulls nearby enemies inward & juggles them sky-high.',
    maxStacks: 2,
  },
  {
    id: 'golden_crits',
    name: 'STREET KING CRITS',
    icon: '💰',
    rarity: 'STREET',
    tag: 'CRIT / SCORE',
    desc: '+25% Critical Hit chance (2.0x golden burst damage) and +50% arcade score multiplier.',
    maxStacks: 3,
  },
  {
    id: 'adrenaline_rush',
    name: 'ADRENALINE RUSH',
    icon: '🚀',
    rarity: 'STREET',
    tag: 'SPEED',
    desc: '+22% Move Speed and +35% faster Zero Fear rage charge on every attack.',
    maxStacks: 2,
  },
  {
    id: 'badger_berserker',
    name: 'HONEY BADGER MYTH',
    icon: '👑',
    rarity: 'MYTHIC',
    tag: 'BERSERKER',
    desc: '+40 Max HP & Full Heal! Below 45% HP, Ruckus deals +40% savage damage with permanent crimson aura.',
    maxStacks: 1,
    onAcquire(player) {
      player.maxHp += 40;
      player.hp = player.maxHp;
    },
  },
];

export function rollPerkDraft(playerPerks, count = 3) {
  const eligible = PERK_POOL.filter((p) => (playerPerks[p.id] || 0) < p.maxStacks);
  const pool = [...eligible];
  const chosen = [];
  while (chosen.length < count && pool.length > 0) {
    // Weighted pick: Mythic slightly rarer, Gold medium, Street common
    const weights = pool.map((p) => (p.rarity === 'MYTHIC' ? 0.65 : p.rarity === 'GOLD' ? 1.15 : 1.35));
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    let pickIdx = 0;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        pickIdx = i;
        break;
      }
    }
    chosen.push(pool.splice(pickIdx, 1)[0]);
  }
  return chosen;
}

export function getStyleRank(stylePoints) {
  if (stylePoints >= 90) return { rank: 'RUCKUS!', color: '#ff2e55', mult: 2.0 };
  if (stylePoints >= 68) return { rank: 'S',       color: '#ffe566', mult: 1.6 };
  if (stylePoints >= 48) return { rank: 'A',       color: '#ff9233', mult: 1.35 };
  if (stylePoints >= 30) return { rank: 'B',       color: '#72e8ff', mult: 1.2 };
  if (stylePoints >= 15) return { rank: 'C',       color: '#6ef7a0', mult: 1.1 };
  return                        { rank: 'D',       color: '#c2ccdf', mult: 1.0 };
}
