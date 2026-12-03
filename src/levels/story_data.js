/**
 * RUCKUS THE HONEY BADGER — "THE GOLDEN HIVE HEIST"
 * Interactive Multi-Panel Comic-Book Story Dialogues + 3D CGI Cutscene Triggers
 * Core Canon: Honey badgers HATE snakes — and cyber-cobra APEX VIPER stole the Golden Hive!
 */

export const STORY_SCENES = {
  intro: {
    chapter: 'PROLOGUE — I HATE SNAKES',
    objective: 'OBJECTIVE: Tear through 8 blocks of Neon Backstreet & make Big Lou talk.',
    beats: [
      {
        side: 'left',
        speaker: 'RUCKUS',
        portrait: 'hurt',
        text: 'Midnight on the Southside... Someone raided the neighborhood sanctuary and jacked our GOLDEN HIVE CORE!',
      },
      {
        side: 'left',
        speaker: 'RUCKUS',
        portrait: 'snarl',
        shout: true,
        text: 'Hold up—what\'s this on the floor?! A SHED CHROME SNAKE SCALE?! I HATE SNAKES!!',
      },
      {
        side: 'right',
        speaker: 'APEX VIPER (HOLO-CALL)',
        enemyKey: 'apex_viper',
        text: 'Sssso glad you found my calling card, little badger. The Iron Syndicate owns this city now. Come try and take it back.',
      },
      {
        side: 'left',
        speaker: 'RUCKUS',
        portrait: 'overdrive',
        shout: true,
        text: 'Cold-blooded, slithery, no-leg freeloaders! Zip the hoodie—time to BRING THE RUCKUS!',
      },
    ],
  },

  boss1_banter: {
    chapter: 'BOSS CONFRONTATION — BIG LOU "IRON JAW"',
    objective: 'BOSS FIGHT: Smash Big Lou "Iron Jaw" and make him spill where the snake went!',
    beats: [
      {
        side: 'right',
        speaker: 'BIG LOU "IRON JAW"',
        enemyKey: 'big_lou',
        text: 'Heh... look what wandered down my alley. Viper told me a mouthy little badger might come crying.',
      },
      {
        side: 'left',
        speaker: 'RUCKUS',
        portrait: 'smirk',
        text: 'Wait—YOU work for a SNAKE, Lou?! A 300-pound bulldog taking orders from a garden hose with fangs?!',
      },
      {
        side: 'right',
        speaker: 'BIG LOU "IRON JAW"',
        enemyKey: 'big_lou',
        shout: true,
        text: 'SHUT IT! Nobody disses the Iron Syndicate! I\'m gonna flatten you with these brass knuckles!',
      },
      {
        side: 'left',
        speaker: 'RUCKUS',
        portrait: 'snarl',
        shout: true,
        text: 'First I crack that chrome jaw—then I go snake hunting! LET\'S GO!',
      },
    ],
  },

  stage2_intro: {
    chapter: 'CHAPTER 2 — TRACKING THE SNAKE TO CHROME DOCKS',
    video: './assets/video/cutscene_stage2.mp4',
    objective: 'OBJECTIVE: Storm 8 piers of Chrome Docks & cut off Apex Viper at Pier 09!',
    beats: [
      {
        side: 'left',
        speaker: 'RUCKUS',
        portrait: 'smirk',
        text: 'Big Lou finally spilled it through a dented jaw: Apex Viper hauled the Golden Hive down to Pier 09 at Chrome Docks.',
      },
      {
        side: 'left',
        speaker: 'RUCKUS',
        portrait: 'snarl',
        text: 'Rain, fog, and a dock full of Syndicate goons? Doesn\'t matter—no snake gets off this pier with what belongs to my block!',
      },
    ],
  },

  boss2_banter: {
    chapter: 'BOSS CONFRONTATION — APEX VIPER "CHROME FANG"',
    objective: 'BOSS FIGHT: Defeat Apex Viper "Chrome Fang" on Pier 09!',
    beats: [
      {
        side: 'right',
        speaker: 'APEX VIPER "CHROME FANG"',
        enemyKey: 'apex_viper',
        text: 'Sssso... the little furball survived my thugs. You really think a street badger can survive my cyber-venom?',
      },
      {
        side: 'left',
        speaker: 'RUCKUS',
        portrait: 'snarl',
        shout: true,
        text: 'I. HATE. SNAKES! Especially oversized chrome-tooth cobras stealing MY Golden Hive!',
      },
      {
        side: 'right',
        speaker: 'APEX VIPER "CHROME FANG"',
        enemyKey: 'apex_viper',
        text: 'Foolish mammal! One strike of my venom blade drops a bull elephant!',
      },
      {
        side: 'left',
        speaker: 'RUCKUS',
        portrait: 'overdrive',
        shout: true,
        text: 'Buddy, I eat cobras for breakfast and nap it off! Come get tied in a pretzel!',
      },
    ],
  },

  stage3_intro: {
    chapter: 'FINAL CHAPTER — SHOWDOWN ON THE NEON PENTHOUSE',
    video: './assets/video/cutscene_stage3.mp4',
    objective: 'OBJECTIVE: Fight across the Penthouse Helipad & finish the Iron Syndicate!',
    beats: [
      {
        side: 'left',
        speaker: 'RUCKUS',
        portrait: 'overdrive',
        shout: true,
        text: 'That slithery coward jumped on a chopper to the Neon Penthouse! Running away? Typical snake move!',
      },
      {
        side: 'left',
        speaker: 'RUCKUS',
        portrait: 'snarl',
        text: 'Zero retreat. Zero surrender. ZERO FEAR. I\'m taking that Golden Hive back TONIGHT!',
      },
    ],
  },

  boss3_banter: {
    chapter: 'FINAL SHOWDOWN — IRON JAW & CHROME FANG',
    objective: 'FINAL BOSS: Defeat BOTH Syndicate leaders & reclaim the Golden Hive!',
    beats: [
      {
        side: 'right',
        speaker: 'APEX VIPER "CHROME FANG"',
        enemyKey: 'apex_viper',
        text: 'Impossssible! You climbed all the way to the Penthouse?! Big Lou—crush this pest NOW!',
      },
      {
        side: 'right',
        speaker: 'BIG LOU "IRON JAW"',
        enemyKey: 'big_lou',
        shout: true,
        text: 'Round two, badger! Bolted my jaw back on and I\'m not letting you walk off this roof!',
      },
      {
        side: 'left',
        speaker: 'RUCKUS',
        portrait: 'overdrive',
        shout: true,
        text: 'A recycled bulldog AND a hissing glow-stick snake?! Two-for-one special! BRING THE RUCKUS!!',
      },
    ],
  },

  ending: {
    chapter: 'EPILOGUE — THE GOLDEN HIVE RETURNS',
    video: './assets/video/cutscene_ending.mp4',
    objective: 'MISSION COMPLETE — THE IRON SYNDICATE HAS FALLEN!',
    beats: [
      {
        side: 'left',
        speaker: 'RUCKUS',
        portrait: 'smirk',
        text: 'Told y\'all I hate snakes. Apex Viper\'s in knots, Big Lou\'s taking a nap, and the Golden Hive Core is coming HOME.',
      },
      {
        side: 'left',
        speaker: 'RUCKUS',
        portrait: 'overdrive',
        shout: true,
        text: 'Remember the name: R-U-C-K-U-S! Next time a cobra steps on my block, I\'m charging rent!',
      },
    ],
  },
};
