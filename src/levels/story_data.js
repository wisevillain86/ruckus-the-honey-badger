/**
 * RUCKUS THE HONEY BADGER — "THE GOLDEN HIVE HEIST" Story & Cutscene Script
 */

export const STORY_SCENES = {
  intro: {
    chapter: 'PROLOGUE — THE GOLDEN HIVE HEIST',
    portrait: 'snarl',
    speaker: 'RUCKUS THE HONEY BADGER',
    objective: 'OBJECTIVE: Tear through 8 blocks of Neon Backstreet & make Big Lou talk.',
    lines: [
      'Midnight on the Southside. The IRON SYNDICATE raided the neighborhood sanctuary and jacked the GOLDEN HIVE CORE — the relic that kept our whole block standing.',
      'Mob enforcer BIG LOU "IRON JAW" locked down the alleys, while cyber-assassin APEX VIPER "CHROME FANG" rigged the docks for getaway.',
      'Wrong badger. Wrong block. Zip the hoodie, lace the high-tops — time to BRING THE RUCKUS.',
    ],
  },
  stage2_intro: {
    chapter: 'CHAPTER 2 — TRACKING THE HIVE TO CHROME DOCKS',
    video: './assets/video/cutscene_stage2.mp4',
    portrait: 'smirk',
    speaker: 'RUCKUS THE HONEY BADGER',
    objective: 'OBJECTIVE: Storm 8 piers of Chrome Docks & cut off Apex Viper before the cargo ships.',
    lines: [
      'Big Lou hit the pavement and spilled everything through a cracked chrome jaw: Apex Viper already hauled the Golden Hive down to Pier 09.',
      'The Chrome Docks are crawling with Iron Bulls, Slash Weasels, and rooftop Bottle Crows.',
      'Grab a Steel Bat or Lead Pipe off the pier — Viper is not leaving this harbor with what belongs to the block.',
    ],
  },
  stage3_intro: {
    chapter: 'FINAL CHAPTER — SHOWDOWN ON THE NEON PENTHOUSE',
    video: './assets/video/cutscene_stage3.mp4',
    portrait: 'overdrive',
    speaker: 'RUCKUS THE HONEY BADGER',
    objective: 'OBJECTIVE: Fight across the Penthouse Helipad & defeat Iron Jaw + Chrome Fang!',
    lines: [
      'Apex Viper barely escaped the docks by chopper and retreated to the Iron Syndicate\'s sky-high Neon Penthouse with the Golden Hive Core.',
      'Big Lou patched himself up and brought the entire Syndicate elite for one final rooftop stand.',
      'Zero retreat. Zero surrender. ZERO FEAR. Let\'s take our city back!',
    ],
  },
  ending: {
    chapter: 'EPILOGUE — THE GOLDEN HIVE RETURNS',
    video: './assets/video/cutscene_ending.mp4',
    portrait: 'overdrive',
    speaker: 'RUCKUS THE HONEY BADGER',
    objective: 'MISSION COMPLETE — THE IRON SYNDICATE HAS FALLEN!',
    lines: [
      'Both Iron Jaw and Chrome Fang are down for the count on the helipad. The Iron Syndicate\'s grip on the city is shattered.',
      'Ruckus hoists the Golden Hive Core under the neon skyline and brings it home to the Southside block.',
      'Remember the name: R-U-C-K-U-S. Never underestimate the honey badger.',
    ],
  },
};
