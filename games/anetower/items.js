// Charms (kept for the whole climb) and inks (one-use, three pockets: a
// bottle of ink that still remembers a few drops of its story). In the code
// inks are still called sweets.
// What a charm does lives in battle.js and run.js, found by its id; this
// table is only its name, words and where it can turn up. `hero` charms are
// only offered to that heroine.

export const CHARMS = {

    daifuku: {name: "Heartwood Bookmark", tier: "common", text: "Raise your Max HP by 8."},
    ribbon: {name: "Crimson Ribbon", tier: "common", text: "Your first Attack each combat deals 8 more damage."},
    bell: {name: "Library Bell", tier: "common", text: "Draw 2 more cards on your first turn."},
    scarf: {name: "Traveller's Cloak", tier: "common", text: "Start each combat with 8 Block."},
    tooth: {name: "Vampire's Fang", tier: "common", text: "Heal 4 HP after each combat."},
    teaset: {name: "Tea Set", tier: "common", text: "Resting at a bonfire heals 15 more HP."},
    maneki: {name: "Dragon's Coin", tier: "common", text: "Gain 30% more gold."},

    hairpin: {name: "Duelist's Glove", tier: "uncommon", text: "Start each combat with 1 Strength."},
    slippers: {name: "Fencer's Boots", tier: "uncommon", text: "Start each combat with 1 Dexterity."},
    compass: {name: "Star Compass", tier: "uncommon", text: "Every third turn, gain 1 Energy."},
    locket: {name: "Heart Locket", tier: "uncommon", text: "Whenever you use your Skill, draw 1 card."},

    vial: {name: "Venom Vial", tier: "uncommon", hero: "veria", text: "At the start of each combat, apply 3 Poison to ALL enemies."},
    sheath: {name: "Lacquered Sheath", tier: "uncommon", hero: "akane", text: "Start each turn with 1 Combo."},
    globe: {name: "Snow Globe", tier: "uncommon", hero: "shiro", text: "Start each combat with 12 Block."},
    lighter: {name: "Stage Lighter", tier: "uncommon", hero: "homura", text: "Start each combat with 4 Heat."},

    crown: {name: "Crown of Stars", tier: "boss", text: "Gain 1 Energy each turn. Card rewards show 2 cards instead of 3."},
    moonmirror: {name: "Moon Mirror", tier: "boss", text: "Your Skill can be used twice each turn."},
    hourglass: {name: "Golden Hourglass", tier: "boss", text: "Gain 1 Energy each turn. You can no longer rest at bonfires."},
    mic: {name: "Idol Microphone", tier: "boss", text: "Gain 1 Energy each turn. Start each combat with 2 Dizzy in your draw pile."},
    wings: {name: "Raven Quill", tier: "boss", text: "Draw 1 more card each turn."}

};


export const SWEETS = {
    milk: {name: "Rose Ink", text: "Heal 20% of your Max HP.", anytime: true},
    soda: {name: "Dragonfire Ink", text: "Deal 20 damage to an enemy.", target: true},
    parfait: {name: "Iron Gall Ink", text: "Gain 12 Block."},
    boba: {name: "Quicksilver Ink", text: "Gain 2 Energy."},
    candy: {name: "Muse's Ink", text: "Draw 3 cards."},
    macaron: {name: "Nightshade Ink", text: "Apply 7 Poison to an enemy.", target: true},
    matcha: {name: "Evil Eye Ink", text: "Apply 2 Weak and 2 Vulnerable to ALL enemies."},
    choco: {name: "Ogre's Ink", text: "Gain 2 Strength."}
};


export const POCKETS = 3;
