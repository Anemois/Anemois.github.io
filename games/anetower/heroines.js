// The four heroines. Each one's deck is built around her Skill: a free
// move, once a turn, that pays off the thing her cards stack up.
//
// `image` is the transparent 4:5 portrait and `face` is its square UI crop.
// `poses` is a 2 x 2 sheet for the scene: ready, attack, cast, in a room.
// `travelPose` optionally replaces the seated pose away from the bonfire.
// `melee` heroines close in on the foe when they play their own attacks.

export const HEROINES = [

    {
        id: "veria",
        name: "Veria",
        title: "Venom Rose",
        element: "Toxin",
        stars: 5,
        hp: 70,
        colour: "#b26ae0",
        glow: "#7ef0b4",
        blurb: "She stepped out of a gothic romance: a gentle gardener of beautiful, deadly flowers. Every thorn she plants is a promise that comes due.",
        deck: ["thorn", "thorn", "thorn", "thorn", "thorn", "petal", "petal", "petal", "petal", "kiss"],
        skill: {
            id: "bloom",
            name: "Toxic Bloom",
            need: 5,
            mult: 3,
            resource: "Poison",
            text: "Pick an enemy with 5+ Poison. Deal 3x its Poison as damage, then halve its Poison."
        },
        image: "art/heroines/veria.webp",
        poses: "art/heroines/veria-poses.webp",
        windup: "art/heroines/veria-windup.webp",
        face: "art/heroines/veria-face.webp"
    },

    {
        id: "akane",
        name: "Akane",
        title: "Crimson Blade",
        element: "Blade",
        stars: 5,
        hp: 76,
        colour: "#ef4f62",
        glow: "#ffd36e",
        blurb: "She stepped out of a wandering-swordsman tale, and she never draws twice. Each cut sets up the next, until one flash ends it.",
        deck: ["slash", "slash", "slash", "slash", "slash", "parry", "parry", "parry", "parry", "swift"],
        skill: {
            id: "iaido",
            name: "Iaido Flash",
            need: 3,
            per: 4,
            sharpen: 2,
            resource: "Combo",
            text: "Needs 3+ Combo. Deal 4 damage per Combo to ALL enemies, then reset Combo. Each Flash adds 2 damage per Combo for the rest of the battle. Each Attack you play gives 1 Combo; Combo fades at the end of your turn."
        },
        image: "art/heroines/akane.webp",
        poses: "art/heroines/akane-poses.webp",
        windup: "art/heroines/akane-windup.webp",
        face: "art/heroines/akane-face.webp",
        melee: true
    },

    {
        id: "shiro",
        name: "Shiro",
        title: "Stillwater Disciple",
        element: "Frost",
        stars: 5,
        hp: 82,
        colour: "#71d7dc",
        glow: "#d7ffff",
        blurb: "On Stillwater Peak, Shiro spent three winters learning to freeze a falling plum blossom. Now she can hold back an avalanche with two fingers.",
        deck: ["shard", "shard", "shard", "shard", "frost", "frost", "frost", "frost", "wall", "bash"],
        skill: {
            id: "crash",
            name: "Glacier Crash",
            need: 12,
            mult: 2,
            resource: "Block",
            text: "Needs 12+ Block. Deal 2x your Block as damage to an enemy, then halve your Block."
        },
        image: "art/heroines/shiro.webp",
        poses: "art/heroines/shiro-poses.webp",
        travelPose: "art/heroines/shiro-scroll.webp",
        windup: "art/heroines/shiro-windup.webp",
        face: "art/heroines/shiro-face.webp"
    },

    {
        id: "homura",
        name: "Homura",
        title: "Ember Magpie",
        element: "Flame",
        stars: 5,
        hp: 72,
        colour: "#ff9a3d",
        glow: "#ffe27a",
        blurb: "She stepped out of a playbill, folded it into a bird, and set its wings alight. The crowd still begs for an encore.",
        deck: ["spark", "spark", "spark", "spark", "fan", "fan", "fan", "fan", "fireball", "fireball"],
        skill: {
            id: "nova",
            name: "Supernova",
            need: 6,
            mult: 5,
            resource: "Heat",
            text: "Needs 6+ Heat. Spend all Heat: deal 5x that much damage to ALL enemies. Ending a turn on 10+ Heat burns you for 3."
        },
        image: "art/heroines/homura.webp",
        poses: "art/heroines/homura-poses.webp",
        windup: "art/heroines/homura-windup.webp",
        face: "art/heroines/homura-face.webp"
    }

];


export const HERO = Object.fromEntries(HEROINES.map(h => [h.id, h]));
