// Every kind of link to the Deadlock tab that ever worked, and what has to stand there: opened by `addresses` in godot.mjs.
// `to`: the address it becomes (when not itself); `place`: where in the room; `on`: what is marked as chosen; `picked`: what a list to choose from
// says; `sees`: the text of the open document; `link`: an address something in it leads to; `holds`: the player whose folder is there; `slip`: which patch is open; `same`: the first names of
// a list, on the flat site (old.html) and on the page, which must read the same in the same order (`from`: here they begin after so many).
// `page`: another file than the page itself

export const OLD_PLAYER = 1049966963, OLD_STEAM = String(76561197960265728n + BigInt(OLD_PLAYER)), MATCH = 110000002;
const heroRows = [`tr[data-href^="#/hero/"]`, `.pl-doc .line-sheet tbody th a`];
const itemRows = [`tr[data-href^="#/item/"]`, `.ev-list tbody th a`];
const ladderRows = [`#view td a[href^="#/player/"]`, `.ld-top li > a, .ld-list li > a`];
const proRows = [`#view tr[data-href^="#/hero/"]`, `.rp-table tbody th a`];

export const ADDRESSES = [
    {at: "", place: "board", sees: /Find a player.*Heroes.*Matches/is},
    {at: "#/", place: "board"},
    {at: "#/heroes", place: "lineup", sees: /Test Hero 3/},
    {at: "#/heroes/", to: "#/heroes", place: "lineup"},
    {at: "#/heroes?rank=high&sort=wr&dir=asc", place: "lineup", sees: /Every hero, by the numbers/, on: "Ascendant", same: heroRows},
    {at: "#/heroes?rank=eternus&view=grid", place: "lineup", on: "Eternus"},
    {at: "#/hero/test-hero-3", place: "desk", sees: /Test Hero 3/},
    {at: "#/hero/test-hero-3?rank=high", place: "desk", sees: /Test Hero 3/, picked: "Ascendant"},
    {at: "#/items", place: "shelf", sees: /Test Item 3/},
    {at: "#/items?slot=spirit&tier=3&sort=wr&dir=asc", place: "shelf", sees: /Every item, by the numbers/, on: "● Spirit", same: itemRows},
    {at: "#/item/test-item-3", place: "desk", sees: /Test Item 3/},
    {at: "#/pro", place: "wire", sees: /Test Hero/, on: "All pros"},
    {at: "#/pro?c=e6&sort=wr&dir=asc&hero=test-hero-2", place: "wire", sees: /Test Hero 2/, on: "Eternus 6", same: proRows},
    {at: "#/matches", place: "projector", sees: /Hidden King/i},
    {at: "#/matches?feed=top&hero=test-hero-2", place: "projector", picked: "test-hero-2"},
    {at: `#/match/${MATCH}`, place: "desk", sees: /Hidden King won/, on: "Result"},
    {at: `#/match/${MATCH}/`, to: `#/match/${MATCH}`, place: "desk", on: "Result"},
    {at: `#/match/${MATCH}?tab=mistakes&p=${OLD_PLAYER}`, place: "desk", on: "Mistakes", picked: `Player ${OLD_PLAYER} · Test Hero 6`},
    {at: `#/match/${MATCH}?tab=fights`, place: "desk", on: "Fights"},
    {at: `#/match/${MATCH}?tab=souls&p=${OLD_PLAYER}`, place: "desk", on: "Souls"},
    {at: `#/match/${MATCH}?tab=time&tu=late`, place: "desk", on: "From 20:00, alive"},
    {at: `#/match/${MATCH}?tab=deaths&dm=mid`, place: "desk", on: "Deaths"},
    {at: `#/match/${MATCH}?tab=board&t=690&c=turn&m=2.8`, place: "table", sees: /Turning point/i, clock: "11:30"},
    {at: "#/players", place: "cabinet"},
    {at: "#/players?q=Test%20Pro", to: "#/players/Test%20Pro", place: "drawer", sees: /Test Pro/, holds: OLD_PLAYER},
    {at: `#/players?q=${OLD_STEAM}`, to: `#/player/${OLD_PLAYER}`, place: "desk", on: "Overview"},
    {at: "#/players?q=Test%20Hero%202", to: "#/hero/test-hero-2", place: "desk", sees: /Test Hero 2/, on: "How to play it"},
    {at: `#/player/${OLD_PLAYER}`, place: "desk", on: "Overview"},
    {at: `#/player/${OLD_STEAM}`, to: `#/player/${OLD_PLAYER}`, place: "desk", on: "Overview"},
    {at: "#/player/Test%20Pro", to: "#/players/Test%20Pro", place: "drawer", sees: /Test Pro/, holds: OLD_PLAYER},
    {at: `#/player/${OLD_PLAYER}?tab=performance&mode=unranked&range=20`, place: "desk", on: "Performance", picked: "Standard"},
    {at: `#/player/${OLD_PLAYER}?tab=economy&hero=1&result=win`, place: "desk", on: "Economy", picked: "Test Hero 1"},
    {at: "#/leaderboard", place: "wanted", on: "Europe", same: ladderRows},
    {at: "#/leaderboard?region=Asia&hero=test-hero-2&page=1", place: "wanted", on: "Asia", picked: "Test Hero 2", same: ladderRows, from: 100},
    {at: "#/patches", place: "typewriter", sees: /Gameplay Update/, slip: 0},
    {at: "#/patches?p=1", place: "typewriter", slip: 1, sees: /Gameplay Update/},
    {at: "#/board", place: "table"},
    // what the first office's objects wrote into the address, from Dec 27 on
    {at: "#/heroes?view=table&sort=ban&dir=desc", place: "lineup", sees: /Every hero, by the numbers/, on: "All ranks"},
    {at: "#/hero/test-hero-3?tab=against", place: "desk", on: "Matchups & items"},
    {at: "#/hero/test-hero-3?tab=time&rank=eternus", place: "desk", on: "Rank & time", picked: "Eternus"},
    {at: "#/hero/nobody", place: "desk", sees: /nobody/i},
    {at: "#/items?view=list", place: "shelf", sees: /Every item, by the numbers/},
    {at: "#/items?slot=weapon&tier=2", place: "shelf", sees: /Test Item \d/},
    {at: "#/item/test-item-3?sort=wr&dir=desc", place: "desk", sees: /Test Item 3/},
    {at: "#/matches?match=110000003", place: "projector", link: "#/match/110000003"},
    {at: "#/pro?c=dlns&range=90", place: "wire", on: "Night Shift"},
    {at: `#/match/${MATCH}?tab=decided`, place: "desk", on: "Turning point"},
    {at: "#/match/12", place: "desk", sees: /12/},
    {at: "#/players/Test%20Pro", place: "drawer", holds: OLD_PLAYER},
    ...["heroes", "laning", "analysis", "builds"].map((tab) => ({at: `#/player/${OLD_PLAYER}?tab=${tab}`, place: "desk", on: tab[0].toUpperCase() + tab.slice(1)})),
    {at: "#/leaderboard?region=NAmerica&page=3", place: "wanted", on: "North America"},
    {at: "#/desk", place: "desk"},
    // (nothing was ever here: the board)
    {at: "#/nothing/here", place: "board"},
    {page: `index.html?id=${OLD_PLAYER}`, to: `#/player/${OLD_PLAYER}`, place: "desk", on: "Overview"},
    {page: "", to: "", place: "board"},
    {page: `player.html?id=${OLD_PLAYER}`, to: `#/player/${OLD_PLAYER}`, place: "desk"},
    {page: "player.html", to: "#/players", place: "cabinet"},
    {page: `next/index.html#/hero/test-hero-3?rank=high`, to: "#/hero/test-hero-3?rank=high", place: "desk"},
    // this page's own address while it was built
    {page: "godot.html", to: "", place: "board"},
    {page: `godot.html#/hero/test-hero-3?rank=high`, to: "#/hero/test-hero-3?rank=high", place: "desk", picked: "Ascendant"},
];
