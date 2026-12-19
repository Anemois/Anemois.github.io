// The "?" rooms. Each option runs a list of outcomes in run.js
// (`outcome`): gold, loseHp, heal, healPct, maxHp, charm, sweet, rare,
// curse, upgradeRandom, cards (choose 1 of 3), pick ("upgrade" or
// "remove" a card of your choice), fight ("elite", with a charm after) and
// gacha. `gold` on an option is its price; `stay` keeps the options up
// after choosing (the machine can be pulled again).

export const EVENTS = {

    gacha: {
        title: "The Fortune Machine",
        art: "gacha",
        text: "A brass machine with a porcelain face waits in an alcove, a coin slot in its chest. A card hangs from its neck: ONE FORTUNE, 40 GOLD. Its eyes follow you.",
        options: [
            {label: "Feed it a coin", note: "40 gold: an ink, a card, or (rarely) a charm", gold: 40, stay: true, do: [{gacha: 1}]},
            {label: "Walk away", note: "", do: []}
        ]
    },

    shrine: {
        title: "The Night Librarian",
        art: "shrine",
        text: "A librarian in ink-black gloves stamps returns by candlelight. \"Stories like to be read properly,\" she murmurs, without looking up. \"I could annotate yours.\"",
        options: [
            {label: "Let her annotate", note: "Upgrade 2 random cards", do: [{upgradeRandom: 2}]},
            {label: "Pay a late fee", note: "50 gold: gain a charm", gold: 50, do: [{charm: 1}]},
            {label: "Nod and leave", note: "", do: []}
        ]
    },

    spring: {
        title: "The Moonlit Fountain",
        art: "spring",
        text: "In a courtyard between the stacks, a fountain runs with clear, cold water. Words are written on the stones beneath it, too deep to read from here.",
        options: [
            {label: "Drink and rest", note: "Heal 30% of your Max HP", do: [{healPct: 30}]},
            {label: "Reach in for the words", note: "Lose 6 HP, upgrade a card", do: [{loseHp: 6}, {pick: "upgrade"}]}
        ]
    },

    library: {
        title: "Whispering Books",
        art: "books",
        text: "Two books float in front of you, whispering. The red one sounds friendly. The black one sounds... hungry.",
        options: [
            {label: "Read the red book", note: "Choose 1 of 3 cards", do: [{cards: 1}]},
            {label: "Read the black book", note: "Gain a rare card and a Heartache", do: [{rare: 1}, {curse: "heartache"}]},
            {label: "Leave them be", note: "", do: []}
        ]
    },

    kitten: {
        title: "The Library Cat",
        art: "kitten",
        text: "A black cat with a bell on its collar watches you from the top of a towering shelf. It looks very stuck, and very proud of it.",
        options: [
            {label: "Climb up and rescue it", note: "Lose 7 HP, gain a charm", do: [{loseHp: 7}, {charm: 1}]},
            {label: "Toss it a treat", note: "15 gold: heal 10 HP", gold: 15, do: [{heal: 10}]},
            {label: "Leave it", note: "", do: []}
        ]
    },

    mirror: {
        title: "Mirror of Truth",
        art: "mirror",
        text: "An old mirror in a cracked gilt frame shows you as you really are. Some parts of the reflection look... unnecessary.",
        options: [
            {label: "Gaze into it", note: "Remove a card from your deck", do: [{pick: "remove"}]},
            {label: "Smash it", note: "Gain 70 gold and a Heartache", do: [{gold: 70}, {curse: "heartache"}]},
            {label: "Leave", note: "", do: []}
        ]
    },

    stall: {
        title: "The Ink Peddler",
        art: "stall",
        text: "A hooded peddler lays out bottles between the shelves. \"Every drop remembers a story,\" he rasps. \"Some remember it a little too well.\"",
        options: [
            {label: "Buy a bottle", note: "30 gold: gain a random ink", gold: 30, do: [{sweet: 1}]},
            {label: "Take a free sniff", note: "Heal 8 HP", do: [{heal: 8}]},
            {label: "Leave", note: "", do: []}
        ]
    },

    duel: {
        title: "Masked Swordswoman",
        art: "duel",
        text: "A masked swordswoman steps out of a torn book of legends and blocks the stairs. \"Every hero in my story had to beat me. Draw.\"",
        options: [
            {label: "Accept the duel", note: "Fight an elite; win a charm", do: [{fight: "elite"}]},
            {label: "Sneak around her", note: "Lose 8 HP", do: [{loseHp: 8}]}
        ]
    },

    star: {
        title: "The Blank Page",
        art: "star",
        text: "A single blank page drifts down and hangs in the air in front of you, waiting. Whatever you write on it will come true, a little.",
        options: [
            {label: "Write \"health\"", note: "Raise your Max HP by 6", do: [{maxHp: 6}]},
            {label: "Write \"wealth\"", note: "Gain 60 gold", do: [{gold: 60}]},
            {label: "Write \"skill\"", note: "Upgrade a card", do: [{pick: "upgrade"}]}
        ]
    }

};
