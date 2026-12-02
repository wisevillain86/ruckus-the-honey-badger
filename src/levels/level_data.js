/**
 * RUCKUS THE HONEY BADGER — 2-Stage Beat-'Em-Up Level Definitions
 * Stage 1: NEON BACKSTREET (Boss: Big Lou "Iron Jaw")
 * Stage 2: CHROME DOCKS    (Boss: Apex Viper "Chrome Fang")
 */

export const LEVELS = [
  {
    key: 'level1',
    title: 'STAGE 1 — NEON BACKSTREET',
    subtitle: 'Clear the Alley & Smash Big Lou "Iron Jaw"',
    length: 3000,
    props: [
      { type: 'hydrant', x: 540, y: 492 },
      { type: 'trash_can', x: 880, y: 482 },
      { type: 'crate', x: 1380, y: 545 },
      { type: 'hydrant', x: 1860, y: 492 },
      { type: 'trash_can', x: 2240, y: 484 },
      { type: 'crate', x: 2540, y: 580 },
    ],
    waves: [
      {
        triggerX: 260,
        lockX: 160,
        spawns: [
          { type: 'alley_rat', offsetX: 880, y: 520 },
          { type: 'alley_rat', offsetX: 980, y: 605 },
          { type: 'slash_weasel', offsetX: 1080, y: 555 },
        ],
      },
      {
        triggerX: 1120,
        lockX: 1020,
        spawns: [
          { type: 'slash_weasel', offsetX: 880, y: 510 },
          { type: 'bottle_crow', offsetX: 1020, y: 585 },
          { type: 'iron_bull', offsetX: 960, y: 630 },
          { type: 'alley_rat', offsetX: -120, y: 540 },
        ],
      },
      {
        triggerX: 2040,
        lockX: 1920,
        bossWave: true,
        spawns: [
          { type: 'big_lou', offsetX: 960, y: 565 },
          { type: 'alley_rat', offsetX: 860, y: 500 },
          { type: 'bottle_crow', offsetX: 1040, y: 625 },
        ],
      },
    ],
  },
  {
    key: 'level2',
    title: 'STAGE 2 — CHROME DOCKS',
    subtitle: 'Storm the Pier & Defeat Apex Viper "Chrome Fang"',
    length: 3100,
    props: [
      { type: 'crate', x: 520, y: 510 },
      { type: 'hydrant', x: 960, y: 492 },
      { type: 'trash_can', x: 1440, y: 488 },
      { type: 'crate', x: 1920, y: 575 },
      { type: 'hydrant', x: 2320, y: 492 },
      { type: 'crate', x: 2660, y: 530 },
    ],
    waves: [
      {
        triggerX: 260,
        lockX: 160,
        spawns: [
          { type: 'slash_weasel', offsetX: 860, y: 515 },
          { type: 'iron_bull', offsetX: 980, y: 590 },
          { type: 'bottle_crow', offsetX: 1060, y: 540 },
        ],
      },
      {
        triggerX: 1180,
        lockX: 1080,
        spawns: [
          { type: 'iron_bull', offsetX: 900, y: 520 },
          { type: 'iron_bull', offsetX: 1020, y: 625 },
          { type: 'slash_weasel', offsetX: -120, y: 565 },
          { type: 'bottle_crow', offsetX: 1080, y: 500 },
        ],
      },
      {
        triggerX: 2080,
        lockX: 1960,
        bossWave: true,
        spawns: [
          { type: 'apex_viper', offsetX: 980, y: 560 },
          { type: 'slash_weasel', offsetX: 880, y: 505 },
          { type: 'bottle_crow', offsetX: 1060, y: 630 },
        ],
      },
    ],
  },
];
