/**
 * RUCKUS THE HONEY BADGER — 3 Full-Length 8-Wave Arcade Stages ("The Golden Hive Heist")
 * Stage 1: NEON BACKSTREET (8,200px, 8 Waves, Boss: Big Lou "Iron Jaw")
 * Stage 2: CHROME DOCKS    (8,600px, 8 Waves, Boss: Apex Viper "Chrome Fang")
 * Stage 3: NEON PENTHOUSE  (9,000px, 8 Waves, Double-Boss Finale!)
 */

export const LEVELS = [
  {
    key: 'level1',
    title: 'STAGE 1 — NEON BACKSTREET',
    subtitle: 'Reclaim the Southside Blocks & Crack Big Lou "Iron Jaw"',
    missionGoal: 'MISSION: Track the stolen Golden Hive through 8 Backstreet blocks',
    bgmTheme: 'stage1',
    length: 8200,
    props: [
      { type: 'hydrant', x: 520, y: 492 },
      { type: 'steel_bat', x: 860, y: 565 },
      { type: 'trash_can', x: 1180, y: 484 },
      { type: 'crate', x: 1720, y: 545 },
      { type: 'hydrant', x: 2280, y: 492 },
      { type: 'lead_pipe', x: 2640, y: 585 },
      { type: 'trash_can', x: 3120, y: 486 },
      { type: 'crate', x: 3680, y: 560 },
      { type: 'hydrant', x: 4220, y: 492 },
      { type: 'steel_bat', x: 4680, y: 545 },
      { type: 'crate', x: 5220, y: 605 },
      { type: 'hydrant', x: 5760, y: 492 },
      { type: 'lead_pipe', x: 6180, y: 550 },
      { type: 'trash_can', x: 6680, y: 486 },
      { type: 'crate', x: 7240, y: 585 },
      { type: 'hydrant', x: 7620, y: 492 },
    ],
    waves: [
      {
        triggerX: 300, lockX: 160,
        spawns: [
          { type: 'alley_rat', offsetX: 880, y: 520 },
          { type: 'alley_rat', offsetX: 980, y: 605 },
          { type: 'slash_weasel', offsetX: 1100, y: 555 },
        ],
      },
      {
        triggerX: 1220, lockX: 1080,
        spawns: [
          { type: 'alley_rat', offsetX: 880, y: 500 },
          { type: 'slash_weasel', offsetX: 990, y: 590 },
          { type: 'bottle_crow', offsetX: 1080, y: 545 },
          { type: 'alley_rat', offsetX: -120, y: 560 },
        ],
      },
      {
        triggerX: 2180, lockX: 2040,
        spawns: [
          { type: 'iron_bull', offsetX: 920, y: 575 },
          { type: 'slash_weasel', offsetX: 1040, y: 510 },
          { type: 'bottle_crow', offsetX: 1080, y: 635 },
        ],
      },
      {
        triggerX: 3160, lockX: 3020,
        spawns: [
          { type: 'alley_rat', offsetX: -120, y: 510 },
          { type: 'slash_weasel', offsetX: 880, y: 540 },
          { type: 'iron_bull', offsetX: 1000, y: 610 },
          { type: 'bottle_crow', offsetX: 1100, y: 505 },
        ],
      },
      {
        triggerX: 4140, lockX: 4000,
        spawns: [
          { type: 'slash_weasel', offsetX: 880, y: 505 },
          { type: 'slash_weasel', offsetX: 980, y: 615 },
          { type: 'iron_bull', offsetX: 1060, y: 560 },
          { type: 'alley_rat', offsetX: -120, y: 575 },
        ],
      },
      {
        triggerX: 5120, lockX: 4980,
        spawns: [
          { type: 'iron_bull', offsetX: 880, y: 525 },
          { type: 'iron_bull', offsetX: 1020, y: 625 },
          { type: 'bottle_crow', offsetX: 1120, y: 550 },
          { type: 'slash_weasel', offsetX: -120, y: 575 },
        ],
      },
      {
        triggerX: 6100, lockX: 5960,
        spawns: [
          { type: 'alley_rat', offsetX: -120, y: 505 },
          { type: 'iron_bull', offsetX: 900, y: 545 },
          { type: 'bottle_crow', offsetX: 1020, y: 625 },
          { type: 'slash_weasel', offsetX: 1100, y: 515 },
          { type: 'bottle_crow', offsetX: 1140, y: 585 },
        ],
      },
      {
        triggerX: 7080, lockX: 6920,
        bossWave: true,
        bossTitle: 'BIG LOU "IRON JAW"',
        bossSubtitle: 'IRON SYNDICATE BACKSTREET ENFORCER',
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
    subtitle: 'Storm Pier 09 & Intercept Apex Viper "Chrome Fang"',
    missionGoal: 'MISSION: Cut off the Golden Hive shipment across 8 piers',
    bgmTheme: 'stage2',
    length: 8600,
    props: [
      { type: 'crate', x: 520, y: 510 },
      { type: 'lead_pipe', x: 860, y: 575 },
      { type: 'hydrant', x: 1280, y: 492 },
      { type: 'trash_can', x: 1840, y: 488 },
      { type: 'steel_bat', x: 2420, y: 560 },
      { type: 'crate', x: 2940, y: 595 },
      { type: 'hydrant', x: 3480, y: 492 },
      { type: 'lead_pipe', x: 4060, y: 535 },
      { type: 'crate', x: 4620, y: 605 },
      { type: 'hydrant', x: 5180, y: 492 },
      { type: 'steel_bat', x: 5740, y: 560 },
      { type: 'trash_can', x: 6320, y: 488 },
      { type: 'crate', x: 6940, y: 575 },
      { type: 'hydrant', x: 7520, y: 492 },
      { type: 'crate', x: 7980, y: 550 },
    ],
    waves: [
      {
        triggerX: 300, lockX: 160,
        spawns: [
          { type: 'slash_weasel', offsetX: 860, y: 515 },
          { type: 'iron_bull', offsetX: 980, y: 590 },
          { type: 'bottle_crow', offsetX: 1080, y: 540 },
        ],
      },
      {
        triggerX: 1320, lockX: 1180,
        spawns: [
          { type: 'slash_weasel', offsetX: -120, y: 545 },
          { type: 'slash_weasel', offsetX: 900, y: 505 },
          { type: 'bottle_crow', offsetX: 1020, y: 615 },
          { type: 'iron_bull', offsetX: 1100, y: 560 },
        ],
      },
      {
        triggerX: 2340, lockX: 2200,
        spawns: [
          { type: 'iron_bull', offsetX: 880, y: 520 },
          { type: 'iron_bull', offsetX: 1010, y: 625 },
          { type: 'bottle_crow', offsetX: 1100, y: 560 },
        ],
      },
      {
        triggerX: 3360, lockX: 3220,
        spawns: [
          { type: 'alley_rat', offsetX: -120, y: 510 },
          { type: 'slash_weasel', offsetX: -140, y: 605 },
          { type: 'iron_bull', offsetX: 920, y: 555 },
          { type: 'bottle_crow', offsetX: 1060, y: 515 },
          { type: 'bottle_crow', offsetX: 1120, y: 620 },
        ],
      },
      {
        triggerX: 4380, lockX: 4240,
        spawns: [
          { type: 'iron_bull', offsetX: 880, y: 515 },
          { type: 'slash_weasel', offsetX: 960, y: 580 },
          { type: 'iron_bull', offsetX: 1060, y: 630 },
          { type: 'slash_weasel', offsetX: -120, y: 540 },
        ],
      },
      {
        triggerX: 5400, lockX: 5260,
        spawns: [
          { type: 'bottle_crow', offsetX: 880, y: 505 },
          { type: 'bottle_crow', offsetX: 1040, y: 625 },
          { type: 'iron_bull', offsetX: 960, y: 565 },
          { type: 'slash_weasel', offsetX: -120, y: 520 },
        ],
      },
      {
        triggerX: 6420, lockX: 6280,
        spawns: [
          { type: 'iron_bull', offsetX: -120, y: 550 },
          { type: 'iron_bull', offsetX: 900, y: 520 },
          { type: 'slash_weasel', offsetX: 1000, y: 610 },
          { type: 'slash_weasel', offsetX: 1100, y: 555 },
        ],
      },
      {
        triggerX: 7460, lockX: 7320,
        bossWave: true,
        bossTitle: 'APEX VIPER "CHROME FANG"',
        bossSubtitle: 'CYBERNETIC SYNDICATE ASSASSIN',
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
    subtitle: 'Reclaim the Golden Hive & Smash the Syndicate Leaders',
    missionGoal: 'FINAL MISSION: Defeat Iron Jaw & Chrome Fang on the Helipad',
    bgmTheme: 'stage3',
    length: 9000,
    props: [
      { type: 'crate', x: 560, y: 520 },
      { type: 'steel_bat', x: 920, y: 575 },
      { type: 'hydrant', x: 1460, y: 492 },
      { type: 'crate', x: 2040, y: 560 },
      { type: 'lead_pipe', x: 2560, y: 545 },
      { type: 'trash_can', x: 3120, y: 488 },
      { type: 'crate', x: 3680, y: 600 },
      { type: 'hydrant', x: 4240, y: 492 },
      { type: 'steel_bat', x: 4820, y: 530 },
      { type: 'crate', x: 5420, y: 585 },
      { type: 'hydrant', x: 6040, y: 492 },
      { type: 'lead_pipe', x: 6620, y: 565 },
      { type: 'crate', x: 7220, y: 545 },
      { type: 'hydrant', x: 7860, y: 492 },
      { type: 'steel_bat', x: 8220, y: 590 },
    ],
    waves: [
      {
        triggerX: 300, lockX: 160,
        spawns: [
          { type: 'slash_weasel', offsetX: 860, y: 505 },
          { type: 'slash_weasel', offsetX: 980, y: 610 },
          { type: 'iron_bull', offsetX: 1080, y: 555 },
        ],
      },
      {
        triggerX: 1380, lockX: 1240,
        spawns: [
          { type: 'iron_bull', offsetX: 880, y: 520 },
          { type: 'bottle_crow', offsetX: 990, y: 580 },
          { type: 'bottle_crow', offsetX: 1090, y: 505 },
          { type: 'slash_weasel', offsetX: -120, y: 590 },
        ],
      },
      {
        triggerX: 2460, lockX: 2320,
        spawns: [
          { type: 'iron_bull', offsetX: -120, y: 540 },
          { type: 'iron_bull', offsetX: 940, y: 595 },
          { type: 'slash_weasel', offsetX: 1040, y: 510 },
          { type: 'bottle_crow', offsetX: 1120, y: 625 },
        ],
      },
      {
        triggerX: 3540, lockX: 3400,
        spawns: [
          { type: 'slash_weasel', offsetX: 860, y: 510 },
          { type: 'slash_weasel', offsetX: 960, y: 615 },
          { type: 'iron_bull', offsetX: 1040, y: 555 },
          { type: 'bottle_crow', offsetX: -120, y: 540 },
        ],
      },
      {
        triggerX: 4620, lockX: 4480,
        spawns: [
          { type: 'iron_bull', offsetX: 860, y: 515 },
          { type: 'iron_bull', offsetX: 980, y: 620 },
          { type: 'iron_bull', offsetX: -130, y: 560 },
          { type: 'bottle_crow', offsetX: 1100, y: 540 },
        ],
      },
      {
        triggerX: 5700, lockX: 5560,
        spawns: [
          { type: 'slash_weasel', offsetX: -120, y: 510 },
          { type: 'slash_weasel', offsetX: 900, y: 575 },
          { type: 'bottle_crow', offsetX: 1020, y: 510 },
          { type: 'iron_bull', offsetX: 1100, y: 620 },
        ],
      },
      {
        triggerX: 6780, lockX: 6640,
        spawns: [
          { type: 'iron_bull', offsetX: 880, y: 525 },
          { type: 'iron_bull', offsetX: 1020, y: 615 },
          { type: 'slash_weasel', offsetX: -120, y: 555 },
          { type: 'bottle_crow', offsetX: 1120, y: 505 },
        ],
      },
      {
        triggerX: 7860, lockX: 7720,
        bossWave: true,
        bossTitle: 'IRON JAW & CHROME FANG',
        bossSubtitle: 'FINAL GOLDEN HIVE ROOFTOP SHOWDOWN',
        bossKey: 'apex_viper',
        spawns: [
          { type: 'big_lou', offsetX: 920, y: 515 },
          { type: 'apex_viper', offsetX: 1060, y: 615 },
        ],
      },
    ],
  },
];
