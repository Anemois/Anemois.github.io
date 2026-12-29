// The board on the back wall: how it is looked at, and where its leads hang. Read from here by the page (the links
// over the leads, papers/leads.js), by the model of the room (dev/deadlock/office3d/things.py, as plain JSON) and by
// the room's test, which holds the place `board` of room.tscn against it. Metres.
//   view: the middle of the picture, how much of the wall has to fit (across, up), how far off the eye stays
//   still: how much of the wall its still picture shows (dev/deadlock/still.mjs)
//   board: middle, width and height, frame included; off: how far its back is from the wall
//   leads: the pin's x, the paper's top edge, its width and height, its tilt; from the board's middle
//   ties: the string, from pin to pin
// "tall" hangs in place of "wide" in a window higher than wide. After a change here: `room.py light`, `room.py build`,
// still.mjs, pack.mjs.

export const BOARD = {
    "wide": {
        "view": {"middle": [0.24, 1.52], "hold": [5.0, 3.08], "stay": 8.8},
        "still": [6.9, 4.0],
        "board": [0, 1.86, 2.84, 1.74],
        "off": 0,
        "leads": {
            "heroes": [-0.98, 0.715, 0.61, 0.343, -0.03],
            "players": [-0.31, 0.755, 0.44, 0.533, 0.025],
            "matches": [0.35, 0.72, 0.52, 0.416, 0.035],
            "board": [1.01, 0.735, 0.53, 0.429, -0.045],
            "items": [-0.99, -0.095, 0.268, 0.428, 0.06],
            "pro": [-0.33, -0.10, 0.50, 0.414, -0.035],
            "leaderboard": [0.35, -0.085, 0.348, 0.464, 0.03],
            "patches": [1.0, -0.09, 0.378, 0.436, -0.055]
        },
        "ties": [["heroes", "players"], ["players", "matches"], ["matches", "board"], ["items", "pro"], ["pro", "leaderboard"], ["leaderboard", "patches"]]
    },
    "tall": {
        "view": {"middle": [0, 1.53], "hold": [1.72, 2.86], "stay": 3.3},
        "still": [2.4, 4.0],
        "board": [0, 1.56, 1.62, 2.48],
        "off": 0.066,
        "leads": {
            "heroes": [-0.36, 1.10, 0.63, 0.354, -0.025],
            "players": [0.37, 1.13, 0.32, 0.388, 0.025],
            "matches": [-0.37, 0.52, 0.45, 0.36, 0.03],
            "board": [0.36, 0.525, 0.45, 0.364, -0.04],
            "items": [-0.38, -0.055, 0.23, 0.367, 0.055],
            "pro": [0.36, -0.055, 0.45, 0.373, -0.035],
            "leaderboard": [-0.38, -0.62, 0.262, 0.349, 0.03],
            "patches": [0.37, -0.62, 0.302, 0.349, -0.05]
        },
        "ties": [["heroes", "players"], ["matches", "board"], ["items", "pro"], ["leaderboard", "patches"]]
    }
};
