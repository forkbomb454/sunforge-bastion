// Rounds 1 to 60, written by hand. The same round is the same in every match, so a player can learn it.
//
// kind   what the round is for:
//          first     something new, on its own and in small numbers
//          mix       known enemies together
//          rush      many fast ones close together
//          tank      few, slow and tough
//          test      everything taught since the last test, at once
//          rest      an easy round to save up and build
//          landmark  the hardest round before a boss, or a mini-boss
//          boss      a boss and its escort
// groups [enemy, how many, seconds between them, seconds after the start, road]
//          Groups overlap when their times do. road only matters on maps with several:
//          'a' is this round's road, 'b' the next one, 'c' the one after. Without it the group splits over all roads.
// hint   one sentence for the player, shown before the round. Only on rounds that bring something new.

const r = (kind, groups, hint = '') => ({ kind, groups, hint });

export const ROUNDS = [
  // ---- 1 to 10: walking, running, armor, air, shields ----
  /* 1 */ r('first', [['skitter', 12, 1, 0, 'a']], 'Build next to a bend, where a tower can shoot for longer.'),
  /* 2 */ r('mix', [['skitter', 8, 0.6, 0, 'a'], ['skitter', 9, 0.6, 9, 'b']]), // two groups from two sides, with a gap to place a second tower
  /* 3 */ r('first', [['dartling', 10, 1.2, 0, 'a']], 'Cinder Runners are fast, so let two towers cover the same stretch of road.'),
  /* 4 */ r('mix', [['skitter', 16, 0.55, 0, 'a'], ['dartling', 8, 0.7, 7, 'b']]), // runners overtake walkers on the way
  /* 5 */ r('first', [['bulwark', 9, 1.3, 0, 'a']], 'Scrap Beetles wear armor that blunts small hits, and rockets get through it.'),
  /* 6 */ r('rush', [['skitter', 16, 0.21, 0], ['skitter', 16, 0.21, 6], ['dartling', 12, 0.26, 11]]), // three quick bursts: is one tower still enough?
  /* 7 */ r('first', [['wisp_air', 9, 1, 0, 'a'], ['skitter', 13, 0.45, 7, 'b']], 'Gale Striders fly straight to the core, so keep a tower close to it.'),
  /* 8 */ r('mix', [['bulwark', 16, 0.6, 0], ['dartling', 16, 0.38, 6]]), // a slow wall soaks up shots while runners slip past it
  /* 9 */ r('first', [['glimmer', 13, 0.85, 0, 'a'], ['skitter', 16, 0.38, 9, 'b']], 'Ward Motes carry a shield that grows back, so keep hitting them until it breaks.'),
  /* 10 */ r('test', [['bulwark', 16, 0.6, 0], ['glimmer', 12, 0.6, 5], ['wisp_air', 10, 0.65, 10], ['dartling', 18, 0.27, 15]]), // armor, shields, air and speed for the first time together

  // ---- 11 to 20: healing, stealth, splitting, heat and heavy plate, then the first boss ----
  /* 11 */ r('first', [['mossling', 20, 0.7, 0]], 'Blight Spores heal as they walk, so finish one before you start on the next.'),
  /* 12 */ r('first', [['veil_stalker', 8, 1.3, 0, 'a'], ['skitter', 18, 0.45, 9, 'b']], 'Veil Stalkers are hidden, and only a tower that sees stealth can shoot them. Scope Mount gives the Crossbow Cat that sight.'),
  /* 13 */ r('first', [['cluster_pod', 13, 1.05, 0], ['mossling', 14, 0.65, 6]], 'Split Pods burst into three Skitters, so hit them early on the road.'),
  /* 14 */ r('mix', [['glimmer', 22, 0.45, 0], ['wisp_air', 20, 0.5, 6], ['veil_stalker', 11, 0.65, 13, 'a']]), // three kinds of hiding: behind shields, in the air, out of sight
  /* 15 */ r('test', [['bulwark', 25, 0.45, 0], ['cluster_pod', 14, 0.8, 4], ['veil_stalker', 17, 0.5, 11], ['wisp_air', 11, 0.45, 16], ['dartling', 22, 0.22, 21]]), // everything since round 11, with hidden ones in the middle of the crowd
  /* 16 */ r('first', [['ember_brute', 20, 1.05, 0]], 'Fire does nothing to a Magma Fiend, and cold hurts it most.'),
  /* 17 */ r('first', [['iron_guard', 11, 1.75, 0, 'a'], ['skitter', 34, 0.28, 8, 'b']], 'Ironclads shrug off light shots, so bring rockets or an upgrade that ignores armor.'),
  /* 18 */ r('rush', [['dartling', 34, 0.2, 0], ['wisp_air', 25, 0.32, 5], ['veil_stalker', 22, 0.29, 13], ['dartling', 34, 0.17, 20]]), // speed on the ground, in the air and out of sight
  /* 19 */ r('landmark', [['iron_guard', 13, 1.2, 0], ['mossling', 25, 0.45, 5], ['cluster_pod', 17, 0.7, 11], ['glimmer', 20, 0.35, 17], ['dartling', 28, 0.21, 24]]), // heavy plate in front, healers and runners behind: the hardest round before Kragmor
  /* 20 */ r('boss', [['kragmor', 1, 0, 0, 'a'], ['bulwark', 17, 0.85, 8, 'b'], ['ember_brute', 8, 1.2, 26]], 'Kragmor is slow, heavily armored and jams towers near it, so spread your towers out and use rockets or poison.'),

  // ---- 21 to 30: cold, jammers, lightning eaters, healers and the first airship ----
  /* 21 */ r('first', [['frost_husk', 22, 0.85, 0], ['skitter', 42, 0.29, 6]], 'Cold does nothing to a Rime Husk, and fire hurts it most.'),
  /* 22 */ r('first', [['emp_saboteur', 6, 2.8, 0, 'a'], ['bulwark', 42, 0.39, 6, 'b']], 'EMP Saboteurs jam towers they pass, so aim at them first or keep a Medic Cat near.'),
  /* 23 */ r('first', [['arc_leech', 25, 0.7, 0], ['cluster_pod', 17, 0.8, 7]], 'Lightning barely touches an Arc Leech, and rockets hurt it most.'),
  /* 24 */ r('first', [['sky_hornet', 7, 2, 0, 'a'], ['ember_brute', 22, 0.7, 6, 'b']], 'Brass Hornets are the fastest flyers, so put reach and fast shots near the core.'),
  /* 25 */ r('test', [['iron_guard', 12, 1.2, 0], ['emp_saboteur', 3, 3.5, 5, 'a'], ['arc_leech', 12, 0.75, 9], ['sky_hornet', 5, 1.3, 16], ['veil_stalker', 14, 0.5, 21]]), // plate, jammers, shields and hornets arrive together
  /* 26 */ r('first', [['siphon_priest', 5, 3.2, 0, 'a'], ['bulwark', 44, 0.35, 5, 'a'], ['mossling', 30, 0.4, 11]], 'Siphon Priests heal everyone around them, so set a tower to aim at the strongest.'),
  /* 27 */ r('first', [['phase_blink', 28, 0.8, 0, 'a'], ['cluster_pod', 25, 0.65, 6, 'b']], 'Blink Shades are hidden and jump ahead, so have stealth sight early and late on the road.'),
  /* 28 */ r('rush', [['dartling', 70, 0.12, 0], ['sky_hornet', 10, 0.75, 7], ['phase_blink', 12, 0.5, 14], ['dartling', 84, 0.1, 20]]), // two stampedes with hornets and shades between them
  /* 29 */ r('first', [['hive_carrier', 10, 2.6, 0], ['iron_guard', 17, 1, 9]], 'Brood Carriers hold runners and a Split Pod, so break them far from the core.'),
  /* 30 */ r('landmark', [['war_zeppelin', 1, 0, 0, 'a'], ['iron_guard', 20, 0.75, 5, 'b'], ['arc_leech', 20, 0.55, 12], ['sky_hornet', 8, 0.95, 19], ['skitter', 56, 0.14, 25]], 'The Iron Dirigible carries a whole squad, so save your abilities for the moment it breaks.'),

  // ---- 31 to 40: slower towers, big healers, gold plate, long-range jammers, then the storm ----
  /* 31 */ r('first', [['frost_howler', 8, 2.2, 0, 'a'], ['skitter', 84, 0.21, 6]], 'Frost-Howlers slow towers close to them, so meet them with long reach.'),
  /* 32 */ r('first', [['thorn_regenerator', 20, 1.05, 0], ['siphon_priest', 5, 2.8, 5]], 'Verdigris Hulks heal quickly, and poison stops most of it.'),
  /* 33 */ r('first', [['gilded_juggernaut', 3, 7, 0, 'a'], ['glimmer', 56, 0.32, 5, 'b']], 'Gilded Juggernauts wear the thickest plate so far, so use heavy hits that ignore armor.'),
  /* 34 */ r('rush', [['veil_stalker', 50, 0.22, 0], ['phase_blink', 36, 0.29, 8], ['wisp_air', 34, 0.26, 15], ['dartling', 70, 0.11, 22]]), // almost everything here is hidden or flying
  /* 35 */ r('test', [['iron_guard', 25, 0.7, 0], ['frost_howler', 7, 2, 5], ['thorn_regenerator', 13, 1.1, 9], ['sky_hornet', 10, 0.85, 17], ['phase_blink', 20, 0.4, 22]]), // plate and healers hold the front while hornets and shades go around
  /* 36 */ r('first', [['aether_valkyrie', 3, 6, 0, 'a'], ['cluster_pod', 36, 0.6, 6]], 'Aether Valkyries are hidden and fly, so you need stealth sight close to the core.'),
  /* 37 */ r('mix', [['hive_carrier', 10, 1.9, 0], ['emp_saboteur', 8, 1.8, 6], ['arc_leech', 20, 0.5, 13]]), // carriers break open while the towers are jammed
  /* 38 */ r('first', [['dread_mortar', 4, 5, 0, 'a'], ['ember_brute', 34, 0.55, 6], ['frost_husk', 31, 0.55, 12]], 'Bastion Breakers jam towers from far away, so do not leave the defense to one big tower.'),
  /* 39 */ r('landmark', [['gilded_juggernaut', 3, 5, 0], ['siphon_priest', 6, 2.2, 3], ['iron_guard', 17, 0.7, 10], ['aether_valkyrie', 2, 5, 18, 'a'], ['phase_blink', 20, 0.35, 22], ['dartling', 70, 0.1, 28]]), // gold plate with healers, then hidden flyers, then a stampede: the hardest round before Zephyrax
  /* 40 */ r('boss', [['zephyrax', 1, 0, 0, 'a'], ['wisp_air', 26, 0.7, 7], ['emp_saboteur', 8, 2, 16], ['sky_hornet', 8, 1.2, 26]], 'Zephyrax flies behind a shield that comes back, so break it with lightning and keep your best towers in its path.'),

  // ---- 41 to 50: the elites, one by one, and the ram ----
  /* 41 */ r('rest', [['skitter', 92, 0.22, 0], ['cluster_pod', 39, 0.5, 6]]), // a big, easy, well-paid crowd after the storm
  /* 42 */ r('first', [['plague_behemoth', 4, 5.5, 0, 'a'], ['mossling', 57, 0.35, 5]], 'Mire Behemoths heal faster than weak fire can hurt them, so poison them first.'),
  /* 43 */ r('first', [['storm_drake', 4, 4.5, 0, 'a'], ['wisp_air', 40, 0.45, 5]], 'Tempest Wyverns bring big shields by air, so do not rely on lightning alone.'),
  /* 44 */ r('rush', [['dartling', 103, 0.1, 0], ['phase_blink', 39, 0.26, 8], ['sky_hornet', 15, 0.6, 16], ['veil_stalker', 57, 0.14, 23]]), // the longest stampede so far
  /* 45 */ r('test', [['gilded_juggernaut', 3, 4.5, 0], ['thorn_regenerator', 13, 1.1, 5], ['dread_mortar', 2, 6, 10, 'a'], ['storm_drake', 2, 5, 17], ['arc_leech', 21, 0.45, 23]]), // four kinds of heavy at once
  /* 46 */ r('first', [['mirror_wraith', 6, 3.2, 0, 'a'], ['iron_guard', 23, 0.7, 5, 'b']], 'Prism Wraiths are hidden, jump ahead and shrug off arcane shots, so mix your damage types.'),
  /* 47 */ r('tank', [['gilded_juggernaut', 5, 4, 0], ['hive_carrier', 10, 1.7, 6], ['dread_mortar', 1, 0, 20, 'a']]), // few enemies, each a wall
  /* 48 */ r('mix', [['aether_valkyrie', 6, 2.8, 0], ['siphon_priest', 9, 1.6, 4], ['plague_behemoth', 3, 5, 8, 'a'], ['glimmer', 46, 0.22, 20]]), // healers keep the behemoths up while hidden flyers go over them
  /* 49 */ r('mix', [['storm_drake', 4, 3, 0], ['emp_saboteur', 14, 1.1, 5], ['iron_guard', 21, 0.6, 12], ['phase_blink', 21, 0.34, 22]]), // big shields above, jammers and plate below
  /* 50 */ r('landmark', [['citadel_ram', 1, 0, 0, 'a'], ['frost_howler', 12, 1.4, 5], ['thorn_regenerator', 16, 0.9, 12, 'b'], ['mirror_wraith', 4, 2.6, 20], ['bulwark', 57, 0.16, 26]], 'The Shatter-Ram is slow and tougher than anything before it, so slow it, weaken it and keep hitting.'),

  // ---- 51 to 60: everything at once, and the brood queen ----
  /* 51 */ r('rest', [['ember_brute', 46, 0.5, 0], ['frost_husk', 46, 0.5, 8]]), // half ignores fire and half ignores cold: a pause for a crew with both
  /* 52 */ r('tank', [['plague_behemoth', 5, 3.8, 0], ['siphon_priest', 10, 1.6, 4], ['thorn_regenerator', 10, 1.1, 18]]), // three kinds of healing at once
  /* 53 */ r('rush', [['aether_valkyrie', 6, 2, 0], ['sky_hornet', 19, 0.5, 5], ['wisp_air', 48, 0.2, 14], ['storm_drake', 2, 3, 22]]), // all air
  /* 54 */ r('mix', [['dread_mortar', 5, 3.4, 0], ['emp_saboteur', 16, 1, 5], ['hive_carrier', 12, 1.2, 13]]), // every tower gets jammed, so many small ones beat one big one
  /* 55 */ r('test', [['gilded_juggernaut', 4, 3.6, 0], ['mirror_wraith', 5, 2.4, 6], ['storm_drake', 3, 3.6, 13], ['frost_howler', 12, 0.9, 19], ['phase_blink', 23, 0.3, 26]]), // gold plate, wraiths and wyverns: each asks for a different tower
  /* 56 */ r('first', [['void_reaver', 1, 0, 0, 'a'], ['cluster_pod', 69, 0.35, 5]], 'The Eclipse Harbinger is hidden, flies and has a huge shield, so bring lightning and stealth sight.'),
  /* 57 */ r('tank', [['war_zeppelin', 2, 9, 0], ['iron_guard', 25, 0.6, 5], ['siphon_priest', 8, 1.4, 14]]), // two airships and healers, plate all the way
  /* 58 */ r('rush', [['mirror_wraith', 7, 1.6, 0], ['phase_blink', 46, 0.24, 6], ['dartling', 138, 0.08, 15], ['aether_valkyrie', 5, 1.4, 22]]), // the last rush: hidden, fast and flying
  /* 59 */ r('landmark', [['citadel_ram', 1, 0, 0, 'a'], ['plague_behemoth', 3, 4, 6], ['gilded_juggernaut', 3, 4, 12], ['storm_drake', 2, 3, 20], ['arc_leech', 28, 0.3, 25]]), // the ram with heavies of three kinds behind it: the hardest round before Morvex
  /* 60 */ r('boss', [['morvex', 1, 0, 0, 'a'], ['mossling', 69, 0.45, 6], ['hive_carrier', 10, 2, 14], ['thorn_regenerator', 14, 1.2, 26]], 'Morvex heals all the time and fills the road with young, so poison her and burn the rest.')
];

/** After round 60: ten rounds that come back in order, each time tougher. [enemy, share of the round's strength, seconds after the start]. */
export const LATE_ROUNDS = [
  /* 1 */ r('rest', [['cluster_pod', 0.5, 0], ['skitter', 0.2, 5], ['ember_brute', 0.3, 10]]),
  /* 2 */ r('rush', [['aether_valkyrie', 0.4, 0], ['sky_hornet', 0.35, 6], ['storm_drake', 0.25, 14]]),
  /* 3 */ r('tank', [['gilded_juggernaut', 0.55, 0], ['iron_guard', 0.45, 7]]),
  /* 4 */ r('rush', [['mirror_wraith', 0.45, 0], ['phase_blink', 0.4, 7], ['veil_stalker', 0.15, 16]]),
  /* 5 */ r('test', [['dread_mortar', 0.3, 0], ['plague_behemoth', 0.3, 6], ['storm_drake', 0.2, 14], ['arc_leech', 0.2, 20]]),
  /* 6 */ r('mix', [['hive_carrier', 0.6, 0], ['emp_saboteur', 0.4, 6]]),
  /* 7 */ r('tank', [['plague_behemoth', 0.45, 0], ['thorn_regenerator', 0.3, 7], ['siphon_priest', 0.25, 10]]),
  /* 8 */ r('mix', [['frost_howler', 0.3, 0], ['gilded_juggernaut', 0.4, 5], ['aether_valkyrie', 0.3, 15]]),
  /* 9 */ r('landmark', [['mirror_wraith', 0.25, 0], ['dread_mortar', 0.25, 5], ['storm_drake', 0.25, 12], ['gilded_juggernaut', 0.25, 18]]),
  /* 10 */ r('landmark', [['iron_guard', 0.4, 4], ['sky_hornet', 0.3, 11], ['phase_blink', 0.3, 18]])
];

/** Boss Rush: who walks with each of the five bosses, so that towers against crowds stay useful. Same shape as the groups above. */
export const BOSS_RUSH_ESCORTS = [
  [['bulwark', 8, 1.35, 3]],
  [['bulwark', 10, 1.35, 3]],
  [['thorn_regenerator', 10, 1.35, 3]],
  [['emp_saboteur', 10, 1.35, 3], ['aether_valkyrie', 2, 2.2, 18]],
  [['emp_saboteur', 12, 1.35, 3], ['aether_valkyrie', 2, 2.2, 21]]
];

/** The sentence to show before round n, or '' when it brings nothing new. */
export function getRoundHint(n) { return ROUNDS[n - 1]?.hint || ''; }
