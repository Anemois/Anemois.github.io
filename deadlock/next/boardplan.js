// The board on the back wall: how large it is and how it is looked at. Read from here by the page (the leads that lie on
// it, papers/clues.js), by the model of the room (dev/deadlock/office3d/things.py, as plain JSON) and by the room's test,
// which holds the place `board` of room.tscn against it. Metres.
//   view: the middle of the picture, how much of the wall has to fit (across, up), how far off the eye stays
//   still: how much of the wall its still picture shows (ONLY=still, dev/deadlock/godot.mjs)
//   board: middle, width and height, frame included; off: how far its back is from the wall
// "tall" hangs in place of "wide" in a window higher than wide. After a change here: `room.py light`, `room.py build`,
// pack.mjs, the stills, pack.mjs. The leads themselves are the page's (css/board.css): the room only has the empty board.

export const BOARD = {
    "wide": {
        "view": {"middle": [0.2, 1.61], "hold": [4.6, 2.86], "stay": 8.8},
        "still": [6.7, 3.9],
        "board": [-0.05, 1.86, 3.2, 1.72],
        "off": 0
    },
    "tall": {
        "view": {"middle": [0, 1.46], "hold": [1.72, 3.16], "stay": 3.3},
        "still": [2.5, 4.1],
        "board": [0, 1.47, 1.66, 2.66],
        "off": 0.066
    }
};
