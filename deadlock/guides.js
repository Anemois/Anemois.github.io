// Hand-written build notes per hero, summarised in my own words from public guides.
// Each entry names its source and the game patch that source covers, so the page can warn
// when a note may be out of date. Item names must match the shop's names exactly
// (the page links them to the item data); a note for an item the hero never buys is ignored.
//
// To add a hero: copy an entry, keep it short, and set `patch` to the patch the guide says.

export const GUIDES_UPDATED = "2026-12-19";

// The last balance patch (Nov 26, 2026). A guide for an earlier patch gets a warning.
export const BALANCE_PATCH = "2026-11-26";


export const GUIDES = {

    "Venator": {
        source: "https://denypick.com/builds/venator/",
        patch: "2026-11-26",
        plan: "A close-range brawler with three kinds of crowd control and no escape. He wins short fights he starts, so builds favour staying alive long enough to finish them.",
        spikes: [
            "Laning: the grenade's healing cut plus Snap Trap (2.25 s root at tier 2) lets him chain Gutshot into a wall stun.",
            "Ira Domini unlock: his stakes can execute, so every root or stun he lands becomes a kill threat.",
            "Late, with Ricochet: Ira Domini's stakes bounce between targets and threaten whole teamfights.",
        ],
        items: {
            "Extra Health": "His kit has no sustain or barrier, so raw health keeps him in lane trades.",
            "Sprint Boots": "He is one of the slowest heroes (6.4 m/s); boots make rotations and chases possible.",
            "Enduring Speed": "Slows are his main way to die, since he has no dash out.",
            "Fleetfoot": "Removes the move-speed loss while shooting, which matters for a close-range gun.",
            "Bullet Lifesteal": "Gives back the sustain his kit lacks during long trades.",
            "Glass Cannon": "Weapon damage also powers his stakes and grenade, so it raises both gun and ability damage.",
            "Frenzy": "Lifesteal and attack speed when low, for a hero who has to win fights he cannot leave.",
        },
        strong: ["Three separate crowd-control tools", "Anti-heal on a short cooldown", "Trap reveals targets"],
        weak: ["No sustain, barrier or escape", "Very slow base movement", "Gutshot only stuns against a wall"],
        against: "Paige, Graves and Rat King (see the note on matchups below).",
    },

    "Lash": {
        source: "https://denypick.com/builds/lash/",
        patch: "2026-11-26",
        plan: "A vertical diver: Grapple in, Ground Strike and Death Slam to lock targets, Flog to heal back. His gun falls off past about 16 m, so items either help him close the gap or carry his abilities.",
        spikes: [
            "About 3k souls: Grapple tier 2 plus Mystic Burst gives roughly 20 m more range, enough to gank other lanes.",
            "Ground Strike tier 2: the slam knocks up and slows, which makes it very hard to walk out of.",
            "Death Slam unlock: grouped enemies become a risk to stand near.",
            "Grapple tier 3: a second charge, so he can dive and still have a way out.",
        ],
        items: {
            "Headshot Booster": "Cheap lane damage on a hero whose gun is strong only up close.",
            "Quicksilver Reload": "Instant reload after an ability, which fits his ability-then-shoot combo.",
            "Mystic Burst": "Front-loads damage onto Ground Strike and Death Slam, his big hits.",
            "Mystic Expansion": "Bigger Ground Strike and Death Slam radius catches more people per engage.",
            "Weakening Headshot": "Strips bullet resist for his whole team during the fights he starts.",
            "Long Range": "Covers the gap past 15 m where his gun normally drops off.",
            "Stamina Mastery": "Extra dash and air jump, so he lines up slams from above more often.",
            "Headhunter": "Rewards the headshots he lands from the air after a slam.",
            "Siphon Bullets": "Steals health from tanks he dives onto, so long fights favour him.",
            "Magic Carpet": "A fast escape with slow immunity, for when a dive goes wrong.",
            "Spirit Burn": "Cuts healing on the targets he slams.",
        },
        strong: ["Vertical engages from angles enemies don't watch", "Flog heals him in trades", "Picks off isolated supports and farmers"],
        weak: ["Threat depends on cooldowns", "Death Slam and mid-air Grapple can be interrupted", "Gun falls off past about 16 m"],
        against: "Graves, Seven and Paige.",
    },

    "Paradox": {
        source: "https://denypick.com/builds/paradox/",
        patch: "2026-10-30",
        plan: "A control caster: Time Wall blocks shots, Pulse Grenade slows, Kinetic Carbine freezes, and Paradoxical Swap pulls an enemy carry into her team. Builds lean on spirit power and cooldowns.",
        spikes: [
            "Ability tier 2: Swap's cooldown drops by 30 s with more range, and Time Wall gains a silence.",
            "Late (40+ min): Swap's upgrade swaps every enemy near the target, which turns it into a teamfight tool.",
        ],
        items: {
            "Extra Spirit": "Her damage comes from spirit-scaling abilities.",
            "Mystic Burst": "Adds burst to Pulse Grenade and Carbine hits.",
            "Arcane Surge": "More range and power on the next ability after a dash-jump, good for landing Swap.",
            "Mystic Vulnerability": "Lowers spirit resist so her team's abilities hit harder after her control lands.",
            "Superior Cooldown": "More Walls and Grenades per fight for an ability-driven kit.",
            "Glass Cannon": "Carbine and weapon hits gain damage once she plays from safety.",
            "Spirit Burn": "Cuts healing on targets she freezes and swaps.",
        },
        strong: ["Layered control", "Can pull a carry out of position or remove a diver", "Grenade controls lane waves"],
        weak: ["No sustain and low durability", "A missed Swap leaves her exposed", "Partial Carbine charges deal little damage"],
        against: "Graves, Kelvin and Paige.",
    },

    "Mina": {
        source: "https://denypick.com/builds/mina/",
        patch: "2026-11-26",
        plan: "A slippery spirit damage hero: Love Bites poke in lane, Rake executes, Sanguine Retreat hops away untargetable. With 630 health and no armour, items buy cooldowns and second chances.",
        spikes: [
            "Laning: Love Bites and Rake give low-risk harass.",
            "Love Bites tier 2: more spirit damage per bullet and a stronger bite.",
            "Retreat tier 3: an extra recast and more range, so one dive rarely catches her.",
            "35+ min: Nox Nostra's bats stack up into a mass silence that decides fights.",
        ],
        items: {
            "Mystic Burst": "Front-loads burst onto her spirit hits.",
            "Extra Stamina": "One more dash for a hero who lives by hopping out.",
            "Reactive Barrier": "Triggers when she is stunned or silenced, her main way to die.",
            "Compress Cooldown": "More casts of Retreat or Nox Nostra.",
            "Spirit Lifesteal": "Turns her spirit damage into the healing she otherwise lacks.",
            "Superior Cooldown": "Retreat and Nox Nostra back faster.",
            "Cheat Death": "A second chance for a 630-health hero.",
            "Diviner's Kevlar": "A big barrier when she ults, covering her lack of armour.",
            "Ethereal Shift": "Four seconds of invulnerability as a second escape.",
        },
        strong: ["Two untargetable hops", "Safe lane harass", "Nox Nostra silences divers"],
        weak: ["Only 630 health, no barrier or armour", "Spirit resist cuts most of her damage", "One baited Retreat can be fatal"],
        against: "Rat King, Paige and Graves. Spirit resist items hurt her most.",
    },

    "Silver": {
        source: "https://denypick.com/builds/silver/",
        patch: "2026-11-26",
        plan: "Two kits in one: a mid-range gunner with Bola and Slam Fire, then a wolf with lifesteal once Lycan Curse fills. Her base form has no healing, so early items cover that.",
        spikes: [
            "1 point in Boot Kick: cooldown 21 s to 15 s.",
            "2 points in Entangling Bola: cooldown 23 s to 15 s, so she can lock movement much more often.",
            "Lycan Curse unlock: adds the wolf form with sustain and an area disarm.",
            "35+ min with lifesteal items: the wolf becomes hard to kill.",
        ],
        items: {
            "Restorative Shot": "Her base form has no healing; this gives some back in lane.",
            "Close Quarters": "Extra damage up close, where Slam Fire and the wolf fight.",
            "Duration Extender": "Longer Bola and Curse, her crowd control and her wolf time.",
            "Berserker": "More weapon damage as she takes hits, which suits staying in melee range.",
            "Phantom Strike": "A gap closer for the wolf.",
            "Frenzy": "Lifesteal and attack speed when low, which keeps the wolf alive.",
        },
        strong: ["Fights well at mid and close range", "Strong early poke", "Slam Fire hurts high-health tanks"],
        weak: ["The wolf transformation is automatic and can trigger at the wrong range", "One escape on a 21 s cooldown", "No healing in base form"],
        against: "Graves, Seven and Paige.",
    },

    "Holliday": {
        source: "https://denypick.com/builds/holliday/",
        patch: "2026-11-26",
        plan: "An aim-based sharpshooter with hard crowd control: Crackshot headshots, Powder Keg launches, Spirit Lasso pulls and stuns. Her strongest stretch is the mid game.",
        spikes: [
            "Spirit Lasso unlock: a guaranteed pick on anyone she can reach.",
            "Crackshot tier 2: about +50 headshot damage and a bullet-resist shred.",
            "Bounce Pad tier 3: the landing stun turns her mobility into an engage.",
            "20 to 35 min: Keg, Bounce Pad and Lasso together give her the best window.",
        ],
        items: {
            "High-Velocity Rounds": "Faster bullets make long-range headshots easier to land.",
            "Extended Magazine": "More shots before reloading for an aim-based gun.",
            "Weakening Headshot": "Her headshots shred bullet resist for the whole team.",
            "Duration Extender": "Longer Lasso stun and Keg effects.",
            "Hollow Point": "Extra weapon damage above 65% health, while she shoots from range.",
            "Spellslinger": "Rewards weaving abilities between shots.",
        },
        strong: ["Mobility from Bounce Pad", "Layered hard CC", "Fast wave clear"],
        weak: ["Low sustain", "Damage depends on aim", "Telegraphed abilities"],
        against: "Graves, Seven and Paige.",
    },

    "Abrams": {
        source: "https://denypick.com/builds/abrams/",
        patch: "2026-09-29",
        plan: "A tanky bruiser who starts fights: Shoulder Charge and Seismic Impact stun, Siphon Life heals. Builds stack duration, health and things that make his engage hard to stop.",
        spikes: [
            "About 3k souls: Shoulder Charge's slow and wall stun confirm kills in lane.",
            "Seismic Impact unlock: he becomes a dive threat from long range.",
            "35+ min: Seismic Impact plus Unstoppable makes his engage hard to cancel.",
        ],
        items: {
            "Debuff Reducer": "Shorter stuns and slows keep him in fights he started.",
            "Duration Extender": "Longer stuns and a longer Siphon Life.",
            "Berserker": "Gains damage from being hit, which a frontliner always is.",
            "Colossus": "Turns his engage into a teamfight-wide slow while tanking damage.",
            "Unstoppable": "Stops him being stunned out of Seismic Impact.",
        },
        strong: ["Strong self-sustain", "Reliable long-range engage", "Absorbs focus fire"],
        weak: ["No threat beyond about 17 m", "Telegraphed engages", "Anti-heal cuts most of his staying power"],
        against: "Rat King, Paige and Graves. Anti-heal items hurt him most.",
    },

    "Yamato": {
        source: "https://denypick.com/builds/yamato/",
        patch: "2026-11-26",
        plan: "An ability assassin with a weak gun: Flying Slash engages, Power Slash bursts from range, Shadow Transformation makes her briefly unkillable. Items buy cooldowns and spirit damage.",
        spikes: [
            "Flying Slash tier 1: cooldown 36 s to 18 s, so she can roam often.",
            "Shadow Transformation unlock (around level 6): her first real all-in.",
            "Flying Slash tier 3: she can grapple to allies, which gives her an escape.",
            "35+ min: Power Slash tier 3 plus Refresher gives a repeatable backline threat.",
        ],
        items: {
            "Melee Lifesteal": "Sustain for a hero whose gun does little.",
            "Spirit Strike": "Adds spirit damage to her melee hits.",
            "Mystic Burst": "Front-loads burst onto Power Slash.",
            "Mystic Vulnerability": "Lowers spirit resist before her follow-up slashes.",
            "Superior Cooldown": "Her whole kit runs on cooldowns.",
            "Refresher": "Resets every cooldown for a second full combo.",
            "Diviner's Kevlar": "A barrier when she ults, covering her lack of one.",
        },
        strong: ["Fast (8.2 m/s) with a long grapple", "Ranged burst from Power Slash", "Crimson Slash heals her in trades"],
        weak: ["695 health and no barrier", "Weak gun", "Telegraphed channel and landing"],
        against: "Graves, Paige and Seven.",
    },

    "Haze": {
        source: "https://denypick.com/builds/haze/",
        patch: "2026-11-26",
        plan: "A single-target carry: Fixation stacks bullet damage on one target, Smoke Bomb picks the fight, Bullet Dance finishes it. She scales well late, so builds ramp her gun and keep her alive.",
        spikes: [
            "Smoke Bomb tier 2: two charges for repeat engages and escapes.",
            "Sleep Dagger tier 2: preloads Fixation stacks, so openers kill faster.",
            "Bullet Dance tier 2: adds evasion during her ult.",
            "40+ min: Fixation tier 3 with lifesteal items gives the highest single-target damage.",
        ],
        items: {
            "Extra Spirit": "Early damage for Sleep Dagger.",
            "Enchanter's Emblem": "Spirit resist and cooldowns while she is healthy.",
            "Spirit Lifesteal": "Healing from her ability damage.",
            "Rapid Recharge": "More Smoke Bomb charges.",
            "Silencer": "Shuts down the target she is ramping Fixation on.",
            "Siphon Bullets": "Fixation fights last long enough for this to pay off.",
        },
        strong: ["Single-target damage that ramps", "Picks her fights with invisibility", "Smoke Bomb tier 3 clears debuffs"],
        weak: ["Bullet Dance is a channel: one stun ends it", "Metal Skin and Ethereal Shift waste her damage window", "Fixation resets when she has to switch targets"],
        against: "Graves, Paige and Seven. Metal Skin and stuns are the standard answers.",
    },

    "Pocket": {
        source: "https://denypick.com/builds/pocket/",
        patch: "2026-11-26",
        plan: "A slippery spirit caster with two escapes: Flying Cloak teleports, Enchanter's Satchel hides him. Builds add spirit power early and survival late.",
        spikes: [
            "Laning: Flying Cloak and Satchel are already online.",
            "Superior Cooldown (mid game): escapes come back fast enough to fight twice.",
            "Flying Cloak tier 3: he can enter and leave a fight with one cooldown.",
            "Affliction tier 3: blocks healing in its aura.",
        ],
        items: {
            "Mystic Burst": "Adds burst onto Barrage.",
            "Extra Spirit": "His damage scales on spirit power.",
            "Mystic Vulnerability": "Lowers spirit resist for his team's follow-up.",
            "Greater Expansion": "Wider Barrage and Affliction areas.",
            "Ethereal Shift": "A third escape when both cooldowns are spent.",
            "Diviner's Kevlar": "A barrier when he ults into a fight.",
        },
        strong: ["Two escapes", "Teleports ignore walls", "Barrage from the air"],
        weak: ["Low spirit resist on a 740-health frame", "No self-healing", "His ult cannot finish a kill alone"],
        against: "Seven, Graves and Paige.",
    },

    "Infernus": {
        source: "https://denypick.com/builds/infernus/",
        patch: "2026-11-26",
        plan: "A close-range damage-over-time hero: Afterburn on every shot, Napalm to amplify and cut healing, Flame Dash to stick, and a stunning ult. He needs to stay in range, so builds add charges and staying power.",
        spikes: [
            "Laning: Napalm plus Afterburn is a strong harass package.",
            "Napalm tier 3: team-wide damage amp and anti-heal on targets.",
            "Flame Dash tier 3: two charges for repeat skirmishes.",
            "Concussive Combustion tier 3: a bigger, longer stun that wins teamfights.",
        ],
        items: {
            "Extra Spirit": "Napalm and Afterburn scale on spirit power.",
            "Extra Charge": "More Flame Dash charges.",
            "Rapid Recharge": "Even more charges for the dash.",
            "Warp Stone": "A blink out when he gets caught up close.",
            "Spirit Burn": "Stacks with Napalm's healing cut.",
            "Silencer": "Removes enemy spirit damage while he burns them.",
        },
        strong: ["Steady damage", "Mix of gun and spirit damage", "Built-in anti-heal", "Ult cannot be interrupted"],
        weak: ["Little burst", "Must fight up close", "Only one defensive tool"],
        against: "Graves, Paige and Rat King.",
    },

    "Shiv": {
        source: "https://denypick.com/builds/shiv/",
        patch: "2026-11-26",
        plan: "An executioner: Serrated Knives chip, Slice and Dice closes in, Killing Blow ends anyone below a health threshold, and Bloodletting delays damage taken. Builds cut cooldowns for more resets.",
        spikes: [
            "Killing Blow unlock: low-health enemies within reach become executes, and kills feed his Rage.",
            "1 point in Slice and Dice: cooldown 16 s to 10 s.",
            "2 points in Killing Blow: 25 s less cooldown and more damage at full Rage.",
            "5 points in Killing Blow: the execute threshold rises to 26%.",
        ],
        items: {
            "Mystic Burst": "Burst on his big ability hits.",
            "Spirit Strike": "Spirit damage on melee hits.",
            "Enchanter's Emblem": "Spirit resist and cooldowns while he is healthy.",
            "Superior Cooldown": "More dashes and knives per fight.",
            "Mystic Reverb": "Lifesteal that splashes, for a hero with no healing.",
            "Ethereal Shift": "Protects the moment he commits with a leap.",
        },
        strong: ["Kills immobile, low-health backliners", "A kill opens another leap", "Bloodletting survives losing trades"],
        weak: ["No healing", "Single-target kit, weak in teamfights", "Hard CC on his dash ends his fight"],
        against: "Graves, Paige and Seven.",
    },

};


// The guide for a hero, with an `outdated` flag when its patch is older than BALANCE_PATCH.
export function guideFor(name) {

    const g = GUIDES[name];
    if(!g)
        return null;

    return { ...g, outdated: g.patch < BALANCE_PATCH };

}
