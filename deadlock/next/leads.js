// The eight leads on the board, in board order (top row left to right, then the bottom row).
// `place` is the station in the room a lead walks to; a lead without one opens today's page.
// No DOM and no 3D here, so the board, the labels and the plain page all read the same list.

export const LEADS = [
    {id: "heroes", label: "Heroes", hint: "the line-up", href: "#/heroes", place: "lineup"},
    {id: "players", label: "Players", hint: "find a name", href: "#/players", place: "cabinet"},
    {id: "matches", label: "Matches", hint: "the projector", href: "#/matches", place: "projector"},
    {id: "board", label: "Strategy map", hint: "the map table", href: "#/board", place: "table"},
    {id: "items", label: "Items", hint: "the evidence shelf", href: "#/items", place: "shelf"},
    {id: "pro", label: "Pro builds", hint: "the wire", href: "#/pro", place: "wire"},
    {id: "leaderboard", label: "Leaderboard", hint: "most wanted", href: "#/leaderboard", place: "wanted"},
    {id: "patches", label: "Patch notes", hint: "what changed", href: "../index.html#/patches"},
];
