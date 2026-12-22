/* Dark Souls III: the trophies. The lists and walkthrough come from dark-souls-3.lists.js. */
{
  const boss = (n, id, name, rarity, how, extra) =>
    ({ id, name, grade: 'bronze', desc: `Defeat ${name}`, rarity, was: `checklist_8_${n}`, how, ...extra });
  const lord = (n, id, name, rarity, how) =>
    ({ id, name, grade: 'silver', desc: `Defeat ${name.replace(/^Lords? of Cinder: /, '')}`, rarity, was: `checklist_8_${n}`, how });
  const covenant = (n, id, name, rarity, how, extra) =>
    ({ id, name: `Covenant: ${name}`, grade: 'bronze', desc: `Discover the ${name} covenant`, rarity, was: `checklist_10_${n}`, how, ...extra });
  const farm = (id, text, r1, r2) => ({ id, text, n: r2 ? 30 : 10, marks: r2 ? [[10, r1], [30, r2]] : [[10, r1]] });

  const concord = farm('farm_concord', 'Proof of a Concord Kept', 'Darkmoon Ring', 'Darkmoon Blade');

  Tracker.addGame({
    id: 'dark-souls-3',
    name: 'Dark Souls III',
    platform: 'PS4, playable on PS5',
    color: '#7a2318',
    wiki: 'https://darksouls3.wiki.fextralife.com/',
    about: 'Plan on three playthroughs: Master of Rings needs items from NG+ and NG++. No trophy needs the DLC.',
    credit: 'Lists and walkthrough from the Dark Souls 3 Cheat Sheet by Zachary Kjellberg and contributors (MIT). Trophy rarity is the share of PSN players, from Platinum Pursuit, December 2026.',
    tags: {
      miss: 'Missable', boss: 'Bosses', npc: 'NPC quests', estus: 'Estus Shards', bone: 'Bone Shards', ring: 'Rings',
      weap: 'Weapons', arm: 'Armor', gest: 'Gestures', sorc: 'Sorceries', pyro: 'Pyromancies', mirac: 'Miracles',
      tome: 'Tomes and scrolls', coal: 'Coals', ash: 'Umbral Ashes', cov: 'Covenants', tit: 'Titanite', gem: 'Gems', misc: 'Other items',
    },
    runs: ['New Game', 'NG+', 'NG++'],
    lists: DS3.lists,
    walkthrough: DS3.walkthrough,
    trophies: [
      { id: 'the-dark-soul', name: 'The Dark Soul', grade: 'platinum', desc: 'Earn every other trophy', rarity: 5.7 },

      { id: 'link-the-first-flame', name: 'To Link the First Flame', grade: 'gold', desc: 'Reach the "To Link the First Flame" ending', rarity: 29.9, was: 'checklist_7_1',
        how: 'The default ending. Beat Soul of Cinder and touch the bonfire. If you took Dark Sigils from Yoel, have the Fire Keeper heal them first.' },
      { id: 'end-of-fire', name: 'The End of Fire', grade: 'gold', desc: 'Reach "The End of Fire" ending', rarity: 22.8, was: 'checklist_7_2',
        how: 'Do not attack the Fire Keeper during the final scene, or you get a different ending with no trophy.',
        steps: [
          { id: 'end_1', text: 'Get the [Eyes of a Fire Keeper](wiki:Eyes+of+a+Fire+Keeper) in the dark Firelink Shrine, in the Untended Graves' },
          { id: 'end_2', text: 'Give the eyes to the Fire Keeper and finish her dialogue' },
          { id: 'end_3', text: 'Beat Soul of Cinder, then use her summon sign by the bonfire instead of touching the flame' },
        ] },
      { id: 'usurpation-of-fire', name: 'The Usurpation of Fire', grade: 'gold', desc: 'Reach "The Usurpation of Fire" ending', rarity: 17.6, was: 'checklist_7_3',
        how: 'You need 8 Dark Sigils: 5 from Yoel and 3 from the ceremony with Anri.',
        missable: 'The easiest trophy to lose. Get all 5 levels from Yoel before you beat the Abyss Watchers, never let the Fire Keeper heal your Dark Sigils, and never kill the pilgrim disguised as a statue.',
        steps: [
          { id: 'usurp_1', text: 'Recruit [Yoel of Londor](wiki:Yoel+of+Londor) near the Foot of the High Wall bonfire' },
          { id: 'usurp_2', text: 'Levels drawn from Yoel, at 0, 2, 6, 12 and 15 Hollowing. Die to gain Hollowing', n: 5 },
          { id: 'usurp_3', text: 'Reload Firelink Shrine and talk to [Yuria of Londor](wiki:Yuria+of+Londor)' },
          { id: 'usurp_4', text: 'Talk to [Anri](wiki:Anri+of+Astora) at the Halfway Fortress bonfire' },
          { id: 'usurp_5', text: 'Beat the Deacons of the Deep, then talk to Anri at Firelink Shrine' },
          { id: 'usurp_6', text: 'Talk to Anri twice in the Catacombs of Carthus. Do not say where Horace is while he is alive' },
          { id: 'usurp_7', text: 'Kill [Horace](wiki:Horace+the+Hushed) in Smouldering Lake, then speak to Anri again before you beat High Lord Wolnir' },
          { id: 'usurp_8', text: 'Talk to Anri at the Church of Yorshka. Leave the statues in that room alone' },
          { id: 'usurp_9', text: 'Beat Pontiff Sulyvahn, then talk to Yuria at Firelink Shrine' },
          { id: 'usurp_10', text: 'Take the Sword of Avowal from the pilgrim in the Darkmoon Tomb and use it on Anri' },
          { id: 'usurp_11', text: 'Talk to Yuria again, then beat Soul of Cinder and touch the bonfire' },
        ] },

      lord(5, 'abyss-watchers', 'Lords of Cinder: Abyss Watchers', 56.9, 'End of Farron Keep. In phase one, let the red-eyed Watcher fight the others. Finish Yoel\'s 5 levels before this fight if you want the Usurpation ending.'),
      lord(10, 'yhorm', 'Lord of Cinder: Yhorm the Giant', 50.3, 'Pick up the Storm Ruler by his throne, then charge its skill and release. A few hits end the fight.'),
      lord(11, 'aldrich', 'Lord of Cinder: Aldrich, Devourer of Gods', 49.9, 'Anor Londo. Stay close to his tail, and run sideways when the arrows fall.'),
      lord(16, 'lothric', 'Lord of Cinder: Lothric, Younger Prince', 45.0, 'Top of the Grand Archives. In phase two, attack Lorian from behind to hit both brothers at once.'),

      { id: 'supreme-weapon', name: 'Supreme Weapon Reinforcement', grade: 'silver', desc: 'Reinforce any weapon to the highest level', rarity: 43.7, was: 'checklist_9_1',
        how: 'One weapon is enough. A normal weapon goes to +10 with the materials below. A boss or unique weapon goes to +5 with twinkling titanite or titanite scales instead, and also needs one slab.',
        farm: [
          { id: 'farm_shard', text: 'Titanite Shard, for +1 to +3', n: 12 },
          { id: 'farm_large', text: 'Large Titanite Shard, for +4 to +6', n: 12 },
          { id: 'farm_chunk', text: 'Titanite Chunk, for +7 to +9', n: 12 },
          { id: 'farm_slab', text: 'Titanite Slab, for +10', n: 1 },
        ] },
      { id: 'master-of-infusion', name: 'Master of Infusion', grade: 'silver', desc: 'Perform all forms of infusion', rarity: 11.2, lists: ['infusions'],
        how: 'Bring all four coals to Andre, then use each gem once. You can infuse the same cheap weapon every time.' },
      { id: 'master-of-sorceries', name: 'Master of Sorceries', grade: 'silver', desc: 'Acquire all sorceries', rarity: 7.9, lists: ['sorceries'],
        missable: 'Orbeck leaves for good if you do not bring him scrolls, so give him each one as you find it.',
        farm: [farm('farm_dregs', 'Human Dregs for Aldrich Faithful', 'Great Deep Soul')] },
      { id: 'master-of-pyromancies', name: 'Master of Pyromancies', grade: 'silver', desc: 'Acquire all pyromancies', rarity: 6.9, lists: ['pyromancies'],
        how: 'Cornyx and Karla sell most of them. Give each tome to the teacher named in the list.',
        farm: [farm('farm_shackle', 'Vertebra Shackle for Mound-makers', 'Bloodlust', 'Warmth')] },
      { id: 'master-of-miracles', name: 'Master of Miracles', grade: 'silver', desc: 'Acquire all miracles', rarity: 6.4, lists: ['miracles'],
        how: 'The covenant miracles take the longest. Start collecting medals and proofs early.',
        farm: [farm('farm_medal', 'Sunlight Medal', 'Sacred Oath', 'Great Lightning Spear'), concord] },
      { id: 'master-of-rings', name: 'Master of Rings', grade: 'silver', desc: 'Acquire all rings', rarity: 6.7, lists: ['rings'],
        how: 'Needs NG+ for the +1 rings and NG++ for the +2 rings. The +3 rings are DLC and do not count.',
        missable: 'Giving Rosaria a Pale Tongue ends Sirris\'s quest, which locks the Silvercat Ring for that playthrough.',
        farm: [concord, farm('farm_wolf', 'Wolf\'s Blood Swordgrass for Watchdogs of Farron', 'Old Wolf Curved Sword', 'Wolf Ring'), farm('farm_tongue', 'Pale Tongue for Rosaria\'s Fingers', 'Obscuring Ring')] },
      { id: 'master-of-expression', name: 'Master of Expression', grade: 'silver', desc: 'Learn all gestures', rarity: 7.5, lists: ['gestures'],
        how: 'There are 33 gestures. You start with 7, and the list has the other 26.',
        missable: 'Darkmoon Loyalty needs Sirris, but Proper Bow needs a Pale Tongue given to Rosaria, which ends Sirris\'s quest. Finish with Sirris first, or split them across two playthroughs.' },
      { id: 'ultimate-bonfire', name: 'Ultimate Bonfire', grade: 'silver', desc: 'Reinforce a bonfire to the highest level', rarity: 34.1, was: 'checklist_9_2', lists: ['bone-shards'],
        how: 'Burn all 10 Undead Bone Shards in the Firelink Shrine bonfire.' },
      { id: 'ultimate-estus', name: 'Ultimate Estus', grade: 'silver', desc: 'Reinforce the Estus Flask to the highest level', rarity: 33.9, was: 'checklist_9_3', lists: ['estus-shards'],
        how: 'Give all 11 Estus Shards to Andre at Firelink Shrine.' },

      covenant(1, 'cov-sunlight', 'Warrior of Sunlight', 53.5, 'Undead Settlement. In the dark house below the burning tree, drop through the hole in the floor.'),
      covenant(2, 'cov-blue', 'Way of Blue', 66.8, 'High Wall of Lothric. Talk to Emma in the chapel before the Vordt fight.'),
      covenant(3, 'cov-sentinels', 'Blue Sentinels', 62.0, 'Talk to Horace, next to Anri at the Halfway Fortress bonfire.'),
      covenant(4, 'cov-darkmoon', 'Blade of the Darkmoon', 33.6, 'From the rotating tower in Anor Londo, walk the invisible path to the Prison Tower. Use the Darkmoon Loyalty gesture in front of Yorshka.',
        { missable: 'The gesture comes from Sirris, so get it before you give Rosaria a Pale Tongue.' }),
      covenant(5, 'cov-rosaria', 'Rosaria\'s Fingers', 44.8, 'Talk to Rosaria in her bed chamber in the Cathedral of the Deep. You do not need to give her a Pale Tongue to join.'),
      covenant(6, 'cov-mound', 'Mound-makers', 36.2, 'Undead Settlement. Walk up behind the undead carrying a cage, without attacking, and interact with the cage.',
        { missable: 'Do this before you beat the Curse-rotted Greatwood.' }),
      covenant(7, 'cov-watchdogs', 'Watchdogs of Farron', 52.4, 'Farron Keep. From the Keep Ruins bonfire, climb the ladder on the tower and pray to the Old Wolf.',
        { missable: 'Join soon after you reach the swamp. The wolf can die later in the story.' }),
      covenant(8, 'cov-aldrich', 'Aldrich Faithful', 35.8, 'After Pontiff Sulyvahn, go through the illusory wall on the left inside the building past the giants. Climb down, beat the two beasts and talk to McDonnell.'),

      { id: 'untended-graves', name: 'Untended Graves', grade: 'bronze', desc: 'Reach the Untended Graves', rarity: 45.6, was: 'checklist_9_4',
        how: 'Beat Oceiros, then go through the illusory wall behind the chest in the room after him.' },
      { id: 'archdragon-peak', name: 'Archdragon Peak', grade: 'bronze', desc: 'Reach Archdragon Peak', rarity: 43.5, was: 'checklist_9_5',
        how: 'Get the Path of the Dragon gesture past Oceiros. Then use it on the ledge outside Irithyll Dungeon, beside the kneeling dragon figure.' },

      boss(1, 'iudex-gundyr', 'Iudex Gundyr', 86.0, 'The first boss, in the Cemetery of Ash. Firebombs work well on his second form.'),
      boss(2, 'vordt', 'Vordt of the Boreal Valley', 68.4, 'High Wall of Lothric. Stay under him and roll towards his charge.'),
      boss(3, 'greatwood', 'Curse-rotted Greatwood', 62.4, 'Undead Settlement, optional. Break the egg sacs on its body. Join Mound-makers first.'),
      boss(4, 'crystal-sage', 'Crystal Sage', 59.2, 'Road of Sacrifices. Rush it whenever it appears. Its copies vanish in one hit.'),
      boss(6, 'deacons', 'Deacons of the Deep', 56.3, 'Cathedral of the Deep. Chase the deacon with the red glow.'),
      boss(7, 'wolnir', 'High Lord Wolnir', 55.1, 'Catacombs of Carthus. Break his three bracelets and stay out of the fog.'),
      boss(9, 'pontiff', 'Pontiff Sulyvahn', 51.7, 'Irithyll. Attack his clone while it forms at the start of phase two.'),
      boss(12, 'dancer', 'Dancer of the Boreal Valley', 49.9, 'High Wall of Lothric, reached through Emma\'s chapel. Stay near her back leg.'),
      boss(13, 'dragonslayer-armour', 'Dragonslayer Armour', 47.7, 'Lothric Castle. Circle towards the shield side and watch for fire from the Pilgrim Butterfly.'),
      boss(8, 'old-demon-king', 'Old Demon King', 48.6, 'Smouldering Lake, optional. Cut the rope bridge in the Catacombs of Carthus and climb down it.'),
      boss(14, 'oceiros', 'Oceiros, the Consumed King', 46.6, 'Consumed King\'s Garden, optional. Opens the way to the Untended Graves.'),
      boss(15, 'champion-gundyr', 'Champion Gundyr', 44.6, 'Untended Graves, optional. He can be parried.'),
      boss(17, 'ancient-wyvern', 'Ancient Wyvern', 43.2, 'Archdragon Peak, optional. Climb past it and plunge onto its head.'),
      boss(18, 'nameless-king', 'The Nameless King', 36.8, 'Archdragon Peak, optional. Ring the great bell to start the fight.'),

      { id: 'enkindle', name: 'Enkindle', grade: 'bronze', desc: 'Light a bonfire flame for the first time', rarity: 94.4, was: 'checklist_9_6', how: 'You get this by playing the opening area.' },
      { id: 'embrace-the-flame', name: 'Embrace the Flame', grade: 'bronze', desc: 'Become a Host of Embers for the first time', rarity: 86.1, was: 'checklist_9_7', how: 'Use an Ember, or beat any major boss.' },
    ],
  });
}
