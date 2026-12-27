// The library's living stories, the fights they come in, and the three
// wings of the library (acts): fables, gothic tales, then myths and endings.
//
// A move is a list of effects on the foe's turn: dmg (+times) at the
// heroine, block, str (itself), strAll (every foe), heal, thorns, ritual
// (Strength every turn from now on), weak / vuln / frail on the heroine,
// add (+n: cards shuffled into her discard pile) and summon (foe ids).
//
// ai: `first` is the opening move; then either `cycle` (in order) or
// `pick` (weighted, never the same move 3 times running, or twice when the
// move says `twice: false`). `half` is a move it switches to the moment it
// drops below half HP.
//
// `image` is its picture (art/foes), and `colour` tints the ink it
// shatters into when it falls. releasePoint marks the hand, jaw, or leading
// edge at release, in sprite widths from the standing position.

// A heroine's Skill can interrupt the Frail part of Silence. Both versions
// take the same place in the Archivist's cycle.
const SILENCE = {block: 15, weak: 2, silence: true};

export const FOES = {

    /* ---------------- Act 1: The Fable Stacks ---------------- */

    puff: {
        image: "art/foes/puff.webp",
        releasePoint: {x: -.67, y: .35},
        name: "Ink Blot", hp: [11, 15], size: 0.75,
        colour: "#22203a",
        moves: {
            tackle: {name: "Splatter", dmg: 5},
            spit: {name: "Smudge", dmg: 3, weak: 1}
        },
        ai: {pick: [["tackle", 6], ["spit", 4]]}
    },

    shroom: {
        image: "art/foes/shroom.webp",
        releasePoint: {x: -.65, y: .49},
        name: "Dreaming Toadstool", hp: [15, 19], size: 0.85,
        colour: "#cfc2a8",
        moves: {
            bonk: {name: "Cap Slam", dmg: 7},
            spores: {name: "Sleeping Spores", vuln: 1},
            grow: {name: "Grow Taller", str: 2, twice: false}
        },
        ai: {first: "spores", pick: [["bonk", 5], ["spores", 2], ["grow", 3]]}
    },

    sprite: {
        image: "art/foes/sprite.webp",
        releasePoint: {x: -.49, y: .63},
        name: "Briar Pixie", hp: [9, 12], size: 0.6,
        colour: "#33402e",
        moves: {
            prick: {name: "Thorn Prick", dmg: 3, times: 2},
            hide: {name: "Hide in the Briars", block: 6}
        },
        ai: {pick: [["prick", 6], ["hide", 4]]}
    },

    tanuki: {
        image: "art/foes/tanuki.webp",
        releasePoint: {x: -.45, y: .42},
        name: "The Big Bad Wolf", hp: [20, 24], size: 0.9,
        colour: "#3d3844",
        moves: {
            smack: {name: "Claw", dmg: 7},
            trick: {name: "Grandma's Nightcap", block: 5, add: "dizzy", n: 1},
            puff: {name: "Huff and Puff", str: 1}
        },
        ai: {pick: [["smack", 5], ["trick", 3], ["puff", 2]]}
    },

    oni: {
        image: "art/foes/oni.webp",
        releasePoint: {x: -.45, y: .55},
        name: "Jack of the Lantern", hp: [54, 58], size: 1.1, elite: true,
        colour: "#c2551e",
        moves: {
            lick: {name: "Flame Lick", dmg: 11},
            fan: {name: "Fan the Flame", str: 3, block: 6},
            bash: {name: "Burning Bash", dmg: 7, times: 2}
        },
        ai: {first: "lick", cycle: ["bash", "fan", "lick"]}
    },

    tengu: {
        image: "art/foes/tengu.webp",
        releasePoint: {x: -.36, y: .42},
        name: "Raven of Nevermore", hp: [30, 33], size: 0.9, elite: true,
        colour: "#24222f",
        moves: {
            gust: {name: "Nevermore", dmg: 8},
            storm: {name: "Feather Storm", dmg: 2, times: 4},
            caw: {name: "Mocking Caw", vuln: 1, block: 6}
        },
        ai: {pick: [["gust", 4], ["storm", 4], ["caw", 2]]}
    },

    kitsune: {
        image: "art/foes/kitsune.webp", battleSheet: "art/bosses/kitsune-battle.webp", cutIn: "art/bosses/kitsune.webp", cutTint: "#7de8ff",
        releasePoint: {x: -.39, y: .28},
        name: "Tamamo, the Nine-Tailed Tale", hp: [150, 150], size: 1.45, boss: true,
        colour: "#221d29",
        moves: {
            foxfire: {name: "Foxfire", dmg: 4, times: 3},
            guard: {name: "Nine-Tail Guard", block: 12, str: 1},
            illusion: {name: "Illusion", weak: 1, add: "dizzy", n: 2},
            bite: {name: "Fox Bite", dmg: 13},
            awaken: {name: "Awaken", str: 2, summon: ["wisp", "wisp"]}
        },
        ai: {first: "foxfire", cycle: ["illusion", "bite", "guard", "foxfire"], half: "awaken"}
    },

    wisp: {
        image: "art/foes/wisp.webp",
        releasePoint: {x: -.29, y: .38},
        name: "Foxfire", hp: [14, 14], size: 0.55,
        colour: "#7fd8ff",
        moves: {
            nip: {name: "Singe", dmg: 5},
            flicker: {name: "Flicker", block: 5, strAll: 1}
        },
        ai: {pick: [["nip", 7], ["flicker", 3]]}
    },

    /* ---------------- Act 2: The Gothic Archive ---------------- */

    doll: {
        image: "art/foes/doll.webp",
        releasePoint: {x: -.42, y: .52},
        name: "Cursed Doll", hp: [32, 36], size: 0.9,
        colour: "#e6dccf",
        moves: {
            wind: {name: "Wind Up", str: 2, block: 8, twice: false},
            punch: {name: "Porcelain Fist", dmg: 11},
            tick: {name: "Tick Tock", dmg: 5, times: 2}
        },
        ai: {first: "wind", pick: [["punch", 4], ["tick", 4], ["wind", 2]]}
    },

    ink: {
        image: "art/foes/ink.webp",
        releasePoint: {x: -.57, y: .63},
        name: "Ink Wraith", hp: [26, 30], size: 0.75,
        colour: "#1e2236",
        moves: {
            splash: {name: "Ink Splash", dmg: 7, weak: 1},
            smear: {name: "Smear", frail: 2, block: 6},
            drip: {name: "Drip", dmg: 4, times: 2}
        },
        ai: {pick: [["splash", 4], ["smear", 3], ["drip", 3]]}
    },

    mimic: {
        image: "art/foes/mimic.webp",
        releasePoint: {x: -.42, y: .26},
        name: "Grimoire Mimic", hp: [38, 42], size: 0.95,
        colour: "#5a1a26",
        moves: {
            chomp: {name: "Chomp", dmg: 14},
            shut: {name: "Snap Shut", block: 12},
            pages: {name: "Loose Pages", add: "dizzy", n: 2, dmg: 4}
        },
        ai: {pick: [["chomp", 4], ["shut", 3], ["pages", 3]]}
    },

    hound: {
        image: "art/foes/hound.webp",
        releasePoint: {x: -.38, y: .34},
        name: "Hound of the Moors", hp: [30, 34], size: 0.85,
        colour: "#2a3834",
        moves: {
            bite: {name: "Gnash", dmg: 7, times: 2},
            howl: {name: "Moor Howl", strAll: 2, twice: false}
        },
        ai: {pick: [["bite", 7], ["howl", 3]]}
    },

    automaton: {
        image: "art/foes/automaton.webp",
        releasePoint: {x: -.56, y: .47},
        name: "Brass Colossus", hp: [112, 116], size: 1.25, elite: true,
        colour: "#8a6a3a",
        moves: {
            charge: {name: "Build Pressure", block: 14, pressure: true},
            hammer: {name: "Steam Hammer", dmg: 28},
            vented: {name: "Vented Hammer", dmg: 20},
            rivets: {name: "Rivet Rain", dmg: 6, times: 3}
        },
        ai: {first: "rivets", cycle: ["charge", "hammer", "rivets"]}
    },

    witch: {
        image: "art/foes/witch.webp",
        releasePoint: {x: -.44, y: .65},
        name: "The Candy-House Witch", hp: [84, 88], size: 1.05, elite: true,
        colour: "#e8e2f0",
        moves: {
            hex: {name: "Hex", vuln: 2, weak: 2, ward: 5},
            shot: {name: "Oven Fire", dmg: 9, times: 2},
            brew: {name: "Bubbling Cauldron", heal: 14, str: 2, twice: false}
        },
        ai: {first: "hex", pick: [["shot", 5], ["hex", 2], ["brew", 3]]}
    },

    archivist: {
        image: "art/foes/archivist.webp", battleSheet: "art/bosses/archivist-battle.webp", cutIn: "art/bosses/archivist.webp", cutTint: "#ffd282",
        releasePoint: {x: -.44, y: .61},
        name: "The Clockwork Archivist", hp: [260, 260], size: 1.5, boss: true,
        colour: "#3a2448",
        moves: {
            index: {name: "Index", summon: ["page", "page"], block: 10, seal: 10},
            overdue: {name: "Overdue!", dmg: 22},
            silence: {...SILENCE, name: "Silence", frail: 2},
            hush: {...SILENCE, name: "Broken Silence"},
            chapter: {name: "Chapter's End", dmg: 7, times: 3},
            revise: {name: "Revised Edition", str: 3, heal: 15}
        },
        ai: {first: "index", cycle: ["chapter", "silence", "overdue", "index"], half: "revise"}
    },

    page: {
        image: "art/foes/page.webp",
        releasePoint: {x: -.55, y: .46},
        name: "Torn Page", hp: [16, 16], size: 0.5,
        colour: "#d8cbb0",
        moves: {
            cut: {name: "Paper Cut", dmg: 6},
            fold: {name: "Fold", block: 6}
        },
        ai: {pick: [["cut", 7], ["fold", 3]]}
    },

    /* ---------------- Act 3: The Unwritten Vault ---------------- */

    jelly: {
        image: "art/foes/jelly.webp",
        releasePoint: {x: -.42, y: .40},
        name: "Abyssal Jelly", hp: [42, 46], size: 0.9,
        colour: "#2a3a6a",
        moves: {
            sting: {name: "Abyss Sting", dmg: 11, weak: 1},
            glow: {name: "Lure Light", block: 12, str: 2, twice: false}
        },
        ai: {pick: [["sting", 6], ["glow", 4]]}
    },

    moth: {
        image: "art/foes/moth.webp",
        releasePoint: {x: -.49, y: .49},
        name: "Moth of Lost Words", hp: [36, 40], size: 0.85,
        colour: "#4a3e56",
        moves: {
            dust: {name: "Forgetting Dust", weak: 2, vuln: 1},
            wing: {name: "Wing Cut", dmg: 8, times: 2}
        },
        ai: {first: "dust", pick: [["wing", 7], ["dust", 3]]}
    },

    cat: {
        image: "art/foes/cat.webp",
        releasePoint: {x: -.51, y: .40},
        name: "The Grinning Cat", hp: [48, 52], size: 0.95,
        colour: "#2c2140",
        moves: {
            pounce: {name: "Pounce", dmg: 17},
            scratch: {name: "Scratch", dmg: 6, times: 3},
            nap: {name: "Fade Away", heal: 10, block: 10, twice: false}
        },
        ai: {pick: [["pounce", 4], ["scratch", 4], ["nap", 2]]}
    },

    cherub: {
        image: "art/foes/cherub.webp",
        releasePoint: {x: -.25, y: .53},
        name: "Fallen Seraph", hp: [50, 54], size: 0.85,
        colour: "#ddd2c0",
        moves: {
            halo: {name: "Dark Halo", strAll: 3, twice: false},
            smite: {name: "Smite", dmg: 18}
        },
        ai: {first: "halo", pick: [["smite", 6], ["halo", 4]]}
    },

    knight: {
        image: "art/foes/knight.webp",
        releasePoint: {x: -.86, y: .21},
        name: "The Black Knight", hp: [172, 176], size: 1.3, elite: true,
        colour: "#2c2c36",
        moves: {
            guard: {name: "None Shall Pass", block: 20, ritual: 1, twice: false},
            comet: {name: "Greatsword", dmg: 30},
            meteor: {name: "Flurry of Blows", dmg: 7, times: 4}
        },
        ai: {first: "guard", cycle: ["meteor", "comet", "guard"]}
    },

    twinA: {
        image: "art/foes/twina.webp",
        releasePoint: {x: -.37, y: .71},
        name: "Lumi, Happy Ending", hp: [92, 92], size: 1.0, elite: true,
        colour: "#fff4dc",
        moves: {
            bless: {name: "Twin Blessing", strAll: 2, block: 10},
            beam: {name: "Light Beam", dmg: 14}
        },
        ai: {cycle: ["beam", "bless"]}
    },

    twinB: {
        image: "art/foes/twinb.webp",
        releasePoint: {x: -.41, y: .68},
        name: "Nyx, Bad Ending", hp: [92, 92], size: 1.0, elite: true,
        colour: "#2a1e2e",
        moves: {
            curse: {name: "Twin Curse", weak: 1, vuln: 1, dmg: 6},
            slash: {name: "Night Slash", dmg: 7, times: 2}
        },
        ai: {cycle: ["curse", "slash"]}
    },

    empress: {
        image: "art/foes/empress.webp", battleSheet: "art/bosses/empress-battle.webp", cutIn: "art/bosses/empress.webp", cutTint: "#e7caff",
        releasePoint: {x: -.40, y: .57},
        name: "Kaguya, Princess of the Moon", hp: [400, 400], size: 1.6, boss: true,
        colour: "#e8e4ff",
        moves: {
            blade: {name: "Lunar Blade", dmg: 10, times: 3},
            eclipse: {name: "Eclipse", vuln: 2, weak: 2, add: "dizzy", n: 3},
            barrier: {name: "Moonlit Barrier", block: 25, str: 2},
            gather: {name: "Gather Moonlight", block: 10, str: 1, reserve: "dim"},
            full: {name: "Full Moon", dmg: 38},
            dim: {name: "Dimmed Moon", dmg: 30},
            wane: {name: "Crescent Fury", str: 3, heal: 20}
        },
        ai: {first: "eclipse", cycle: ["blade", "gather", "full", "barrier", "blade", "eclipse"], half: "wane"}
    }

};


export const ACTS = [

    {
        name: "The Fable Stacks",
        floors: "1F - 10F",
        weak: [["puff"], ["sprite", "sprite"], ["shroom"], ["puff", "sprite"]],
        strong: [["puff", "puff", "sprite"], ["tanuki"], ["shroom", "puff"], ["tanuki", "sprite"], ["sprite", "sprite", "sprite"], ["shroom", "sprite"]],
        elite: [["oni"], ["tengu", "tengu"]],
        boss: ["kitsune"]
    },

    {
        name: "The Gothic Archive",
        floors: "11F - 20F",
        weak: [["doll"], ["ink", "ink"], ["hound"]],
        strong: [["mimic", "ink"], ["doll", "hound"], ["hound", "hound"], ["mimic", "doll"], ["ink", "ink", "ink"], ["doll", "ink"]],
        elite: [["automaton"], ["witch"]],
        boss: ["archivist"]
    },

    {
        name: "The Unwritten Vault",
        floors: "21F - 30F",
        weak: [["jelly"], ["moth", "moth"], ["cat"]],
        strong: [["jelly", "moth"], ["cat", "moth"], ["cherub", "jelly"], ["cat", "cherub"], ["moth", "moth", "jelly"], ["cherub", "cherub"]],
        elite: [["knight"], ["twinA", "twinB"]],
        boss: ["empress"]
    }

];


// every foe a wing (act) can show, the ones they summon included
export function actFoes(act){

    const ids = new Set(Object.values(ACTS[act]).filter(Array.isArray).flat(2));

    // the set grows while it is walked, so summons of summons count too
    for(const id of ids)
        for(const move of Object.values(FOES[id].moves))
            for(const summoned of move.summon ?? [])
                ids.add(summoned);

    return [...ids];

}
