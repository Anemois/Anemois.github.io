# Anemois's Website

Small browser games and a Deadlock stats section: plain ES modules and
canvas, with no build step and no dependencies (only the Deadlock page is packed
after a change, see "Generated files"). Repo:
`github.com/Anemois/Anemois.github.io`. Live on the NTU CSIE web space at
https://www.csie.ntu.edu.tw/~b14902029/. The multiplayer relay (`server/`)
runs on Render's free tier at `wss://anemois-game-server.onrender.com/ws`.

## Read the guide for the part you're changing

| working on | read first |
| --- | --- |
| `deadlock/`, `dev/deadlock/` | `deadlock/CLAUDE.md` and `deadlock/lessons.md` |
| `games/anecrawler/`, `dev/anecrawler/` | `games/anecrawler/CLAUDE.md` |
| `games/anetower/`, `dev/anetower/` | `games/anetower/CLAUDE.md` |
| `games/brainstorm*`, `server/brainstorm/` | `server/brainstorm/readme.md` |
| `server/` | `server/README.md` |
| any test or tool | `dev/readme.md` |

Files can be long: grep for the name you need and read only those lines.

## Ground rules

- **Never commit or push.** Show the owner the diff and let them commit,
  even when Claude has GitHub access to this repo. Don't run git commands
  that change history or the working tree (commit, push, pull, stash,
  checkout, reset, merge). `git status`, `git diff` and `git log` are fine.
- **The one exception is the `claude-auto` branch.** Claude may commit and
  push there, never to main or any other branch, and never force-push. The
  owner asks what changed and does the merge.
- Don't touch uncommitted changes the owner made unless asked. Look at
  `git status` and `git diff` before editing.
- Ask before deleting files.
- After a change, say briefly what changed and what to try, and remind the
  owner if it isn't committed.

## Code style

- Clean, modular, minimal code.
- 4-space indent, and `if(x)` with no space.
- A blank line after `{` and before `}` of multi-line blocks.
- Two blank lines between functions.
- A short plain-English comment on anything not obvious.
- Lowercase file and folder names.

## How the page works

- `GAMES` in index.js lists each game (`name`, `title`, `column` 0/1 or
  `full`, `order`). For each one it loads
  `games/<name>/<name>.html/.css/.js` and calls the module's
  `init(container)`.
- The page appears once every game has loaded, so a slow game delays all of
  them. A game that fails shows a message in its own card.
- Hovering a card opens it and a click pins it. The open card floats while
  its slot keeps the closed height, so nothing on the page moves.
- Full-width cards show only their header until opened; index.js slides the
  body with an inline max-height. Never hide a game's `-content` with
  `display`: it can't slide.

Games whose names don't say what they are:

- `anefk`: an idle blob-clicker.
- `anetd`: a balloon tower defence.
- `anecrawler`: a co-op dungeon crawler.
- `anez`: a roguelike dive into a drowned foundry, alone or with a partner.
- `anetower`: a deckbuilding climb.
- `brainstorm-card`: 午後激盪, a Godot card battler by the owner and friends.
  It opens the web export in `games/brainstorm/`.

Shared code in `lib/`:

- `fx.js`: particles, rings, bolts, floating text, screen shake.
- `sound.js`: sound effects made in code (Web Audio, no files).
- `savebox.js`: the export/import dialog. Never use `prompt` or `alert`.
- `savecode.js`: sealed saves and export codes. Old plain-base64 codes are
  refused on purpose, because players used them to cheat.

## Generated files: never edit by hand

- `games/brainstorm/`: the Godot web export. Re-export it with
  `node dev/brainstorm/godot.mjs export`.
- `deadlock/pack/` and the `window.pack` line and packed styles of `deadlock/index.html`: the Deadlock
  page's scripts and styles in a few files. After any change in `deadlock/next/` run
  `node dev/deadlock/pack.mjs` (its head says what it needs) and commit what it
  writes. `dev/check.mjs` fails while the pack is older than its sources; open the
  page with `?src` to see the sources without packing.
- `deadlock/next/data/mapdata.js` (and `deadlock/mapdata.js`): built by `dev/deadlock/mapbuild.mjs`.

## Testing

```
node dev/check.mjs              every script parses, every import exists
node dev/<area>/smoke.mjs       anecrawler, anetower, anefk, anez or deadlock
node dev/saves.mjs              after touching saves or lib/savecode.js
node dev/serve.mjs              the site on http://localhost:8765/?dev
```

- Run check and the area's smoke test after every change. Run its browser
  test too when drawing or UI changed (see `dev/readme.md`).
- Add a check to smoke.mjs for every bug fixed and every new mechanic.
- Look at as few screenshots as you can.

## Pitfalls

- `node --check file.js` can pass a broken file, because there is no
  package.json at the top. Use `dev/check.mjs`.
- Run only one `node server.js` at a time.
- Measure before optimizing. The idle page is about 99% idle; the known
  slow spot is the first load.
