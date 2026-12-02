/**
 * RUCKUS THE HONEY BADGER — 3 Extended Multi-Zone Arcade Beat-'Em-Up Stages
 * Stage 1: NEON BACKSTREET (6,200px, 6 Waves, Boss: Big Lou "Iron Jaw")
 * Stage 2: CHROME DOCKS    (6,500px, 6 Waves, Boss: Apex Viper "Chrome Fang")
 * Stage 3: NEON PENTHOUSE  (6,800px, 6 Waves, Double-Boss Finale!)
 */

export const LEVELS = [
  {
    key: 'level1',
    title: 'STAGE 1 — NEON BACKSTREET',
    subtitle: 'Fight Down 6 Blocks & Smash Big Lou "Iron Jaw"',
    bgmTheme: 'stage1',
    length: 6200,
    props: [
      { type: 'hydrant', x: 540, y: 492 },
      { type: 'trash_can', x: 920, y: 482 },
      { type: 'lead_pipe', x: 1320, y: 570 },
      { type: 'crate', x: 1680, y: 540 },
      { type: 'hydrant', x: 2260, y: 492 },
      { type: 'trash_can', x: 2680, y: 486 },
      { type: 'crate', x: 3180, y: 595 },
      { type: 'hydrant', x: 3680, y: 492 },
      { type: 'steel_bat', x: 4120, y: 540 },
      { type: 'crate', x: 4580, y: 520 },
      { type: 'hydrant', x: 5060, y: 492 },
      { type: 'trash_can', x: 5440, y: 486 },
      { type: 'crate', x: 5780, y: 600 },
    ],
    waves: [
      {
        triggerX: 300,
        lockX: 160,
        spawns: [
          { type: 'alley_rat', offsetX: 880, y: 520 },
          { type: 'alley_rat', offsetX: 980, y: 605 },
          { type: 'slash_weasel', offsetX: 1100, y: 555 },
        ],
      },
      {
        triggerX: 1240,
        lockX: 1080,
        spawns: [
          { type: 'alley_rat', offsetX: 880, y: 500 },
          { type: 'slash_weasel', offsetX: 990, y: 590 },
          { type: 'bottle_crow', offsetX: 1080, y: 545 },
          { type: 'alley_rat', offsetX: -120, y: 560 },
        ],
      },
      {
        triggerX: 2220,
        lockX: 2060,
        spawns: [
          { type: 'iron_bull', offsetX: 920, y: 575 },
          { type: 'slash_weasel', offsetX: 1040, y: 510 },
          { type: 'bottle_crow', offsetX: 1080, y: 635 },
        ],
      },
      {
        triggerX: 3240,
        lockX: 3080,
        spawns: [
          { type: 'alley_rat', offsetX: -120, y: 510 },
          { type: 'slash_weasel', offsetX: 880, y: 540 },
          { type: 'iron_bull', offsetX: 1000, y: 610 },
          { type: 'bottle_crow', offsetX: 1100, y: 505 },
        ],
      },
      {
        triggerX: 4260,
        lockX: 4100,
        spawns: [
          { type: 'iron_bull', offsetX: 880, y: 525 },
          { type: 'iron_bull', offsetX: 1020, y: 625 },
          { type: 'slash_weasel', offsetX: -120, y: 575 },
          { type: 'bottle_crow', offsetX: 1120, y: 560 },
        ],
      },
      {
        triggerX: 5160,
        lockX: 4920,
        bossWave: true,
        bossTitle: 'BIG LOU "IRON JAW"',
        bossSubtitle: 'BACKSTREET MOB ENFORCER',
        bossKey: 'big_lou',
        spawns: [
          { type: 'big_lou', offsetX: 960, y: 565 },
          { type: 'alley_rat', offsetX: 860, y: 500 },
          { type: 'bottle_crow', offsetX: 1060, y: 630 },
        ],
      },
    ],
  },
  {
    key: 'level2',
    title: 'STAGE 2 — CHROME DOCKS',
    subtitle: 'Storm 6 Piers & Defeat Apex Viper "Chrome Fang"',
    bgmTheme: 'stage2',
    length: 6500,
    props: [
      { type: 'crate', x: 520, y: 510 },
      { type: 'hydrant', x: 980, y: 492 },
      { type: 'steel_bat', x: 1460, y: 585 },
      { type: 'trash_can', x: 1880, y: 488 },
      { type: 'crate', x: 2420, y: 550 },
      { type: 'hydrant', x: 2940, y: 492 },
      { type: 'lead_pipe', x: 3480, y: 520 },
      { type: 'crate', x: 3960, y: 605 },
      { type: 'hydrant', x: 4520, y: 492 },
      { type: 'trash_can', x: 4960, y: 488 },
      { type: 'steel_bat', x: 5440, y: 555 },
      { type: 'crate', x: 5920, y: 590 },
    ],
    waves: [
      {
        triggerX: 300,
        lockX: 160,
        spawns: [
          { type: 'slash_weasel', offsetX: 860, y: 515 },
          { type: 'iron_bull', offsetX: 980, y: 590 },
          { type: 'bottle_crow', offsetX: 1080, y: 540 },
        ],
      },
      {
        triggerX: 1320,
        lockX: 1160,
        spawns: [
          { type: 'slash_weasel', offsetX: -120, y: 545 },
          { type: 'slash_weasel', offsetX: 900, y: 505 },
          { type: 'bottle_crow', offsetX: 1020, y: 615 },
          { type: 'iron_bull', offsetX: 1100, y: 560 },
        ],
      },
      {
        triggerX: 2380,
        lockX: 2220,
        spawns: [
          { type: 'iron_bull', offsetX: 880, y: 520 },
          { type: 'iron_bull', offsetX: 1010, y: 625 },
          { type: 'bottle_crow', offsetX: 1100, y: 560 },
        ],
      },
      {
        triggerX: 3440,
        lockX: 3280,
        spawns: [
          { type: 'alley_rat', offsetX: -120, y: 510 },
          { type: 'slash_weasel', offsetX: -140, y: 605 },
          { type: 'iron_bull', offsetX: 920, y: 555 },
          { type: 'bottle_crow', offsetX: 1060, y: 515 },
          { type: 'bottle_crow', offsetX: 1120, y: 620 },
        ],
      },
      {
        triggerX: 4480,
        lockX: 4320,
        spawns: [
          { type: 'iron_bull', offsetX: 880, y: 515 },
          { type: 'slash_weasel', offsetX: 960, y: 580 },
          { type: 'iron_bull', offsetX: 1060, y: 630 },
          { type: 'slash_weasel', offsetX: -120, y: 540 },
        ],
      },
      {
        triggerX: 5440,
        lockX: 5220,
        bossWave: true,
        bossTitle: 'APEX VIPER "CHROME FANG"',
        bossSubtitle: 'CYBERNETIC DOCK ASSASSIN',
        bossKey: 'apex_viper',
        spawns: [
          { type: 'apex_viper', offsetX: 980, y: 560 },
          { type: 'slash_weasel', offsetX: 880, y: 505 },
          { type: 'bottle_crow', offsetX: 1080, y: 630 },
        ],
      },
    ],
  },
  {
    key: 'level3',
    title: 'STAGE 3 — NEON PENTHOUSE ROOFTOP',
    subtitle: 'Survive the Sky-High Gauntlet & Take the Crown',
    bgmTheme: 'stage3',
    length: 6800,
    props: [
      { type: 'crate', x: 560, y: 520 },
      { type: 'steel_bat', x: 960, y: 575 },
      { type: 'hydrant', x: 1460, y: 492 },
      { type: 'crate', x: 2040, y: 560 },
      { type: 'trash_can', x: 2560, y: 488 },
      { type: 'lead_pipe', x: 3120, y: 545 },
      { type: 'crate', x: 3680, y: 600 },
      { type: 'hydrant', x: 4240, y: 492 },
      { type: 'steel_bat', x: 4820, y: 530 },
      { type: 'crate', x: 5360, y: 585 },
      { type: 'hydrant', x: 5860, y: 492 },
      { type: 'crate', x: 6240, y: 555 },
    ],
    waves: [
      {
        triggerX: 300,
        lockX: 160,
        spawns: [
          { type: 'slash_weasel', offsetX: 860, y: 505 },
          { type: 'slash_weasel', offsetX: 980, y: 610 },
          { type: 'iron_bull', offsetX: 1080, y: 555 },
        ],
      },
      {
        triggerX: 1380,
        lockX: 1220,
        spawns: [
          { type: 'iron_bull', offsetX: 880, y: 520 },
          { type: 'bottle_crow', offsetX: 990, y: 580 },
          { type: 'bottle_crow', offsetX: 1090, y: 505 },
          { type: 'slash_weasel', offsetX: -120, y: 590 },
        ],
      },
      {
        triggerX: 2480,
        lockX: 2320,
        spawns: [
          { type: 'iron_bull', offsetX: -120, y: 540 },
          { type: 'iron_bull', offsetX: 940, y: 595 },
          { type: 'slash_weasel', offsetX: 1040, y: 510 },
          { type: 'bottle_crow', offsetX: 1120, y: 625 },
        ],
      },
      {
        triggerX: 3580,
        lockX: 3420,
        spawns: [
          { type: 'slash_weasel', offsetX: 860, y: 510 },
          { type: 'slash_weasel', offsetX: 960, y: 615 },
          { type: 'iron_bull', offsetX: 1040, y: 555 },
          { type: 'bottle_crow', offsetX: -120, y: 540 },
          { type: 'alley_rat', offsetX: 1120, y: 525 },
        ],
      },
      {
        triggerX: 4680,
        lockX: 4520,
        spawns: [
          { type: 'iron_bull', offsetX: 860, y: 515 },
          { type: 'iron_bull', offsetX: 980, y: 620 },
          { type: 'iron_bull', offsetX: -130, y: 560 },
          { type: 'bottle_crow', offsetX: 1100, y: 540 },
        ],
      },
      {
        triggerX: 5720,
        lockX: 5500,
        bossWave: true,
        bossTitle: 'IRON JAW & CHROME FANG',
        bossSubtitle: 'FINAL PENTHOUSE TAG-TEAM SHOWDOWN',
        bossKey: 'apex_viper',
        spawns: [
          { type: 'big_lou', offsetX: 920, y: 515 },
          { type: 'apex_viper', offsetX: 1060, y: 615 },
        ],
      },
    ],
  },
];
