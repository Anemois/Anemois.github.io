// The strategy board: hero tokens on the map, with a pen, arrows, pins and an eraser. The map is
// mapdata.js (the ground real heroes walked, and where each structure stands, all from match paths).
// Two places use it: #/board (a free board, kept in localStorage) and a match page's Board tab, where
// a timeline puts every player where they stood at that second, with fallen structures and the dead.
// Views build HTML strings (also drawn in Node for the tests); mountBoards() wires them up in the browser.
import { MAP, toBoard } from "./mapdata.js";
import { groundPaths } from "./ground.js";
import { esc, href, mmss, TEAMS, help } from "./ui.js";


const W = 1000;
const H = Math.round(W * MAP.aspect);
const SAVE = "dl-board-v1";
const TOKEN_R = 30;
const ERASE_NEAR = 0.025; // how close (share of the map's width) the eraser must pass to a mark
const INKS = [["silver", "Silver"], ["red", "Red"], ["t0", TEAMS[0]], ["t1", TEAMS[1]]];
const TOOLS = [["move", "Move", "✥"], ["pen", "Pen", "✎"], ["arrow", "Arrow", "➚"], ["pin", "Pin", "⌖"], ["erase", "Erase", "⌫"]];

// what each board needs in the browser, by its id (set while the view's HTML is built)
const BOARDS = new Map();
let boardSeq = 0;


// ------------------------------------------------------------ the map, drawn once

let groundCache = null;

// The walked ground as smooth outlines (ground.js), drawn once.
function groundSvg() {

    return (groundCache ??= groundPaths((r, c) => +MAP.ground[r][c], MAP.cols, MAP.rows, W, H));

}


const X = (v) => (v * W).toFixed(1);
// structures by kind: Guardians and Walkers along the lanes, the base pieces, the Patron
const GLYPH = {
    Guardian: (x, y) => `<rect x="${x - 9}" y="${y - 9}" width="18" height="18"/>`,
    Walker: (x, y) => `<path d="M${x} ${y - 15}L${x + 13} ${y}L${x} ${y + 15}L${x - 13} ${y}Z"/>`,
    "Base Guardian": (x, y) => `<rect x="${x - 8}" y="${y - 8}" width="16" height="16" transform="rotate(45 ${x} ${y})"/>`,
    Shrine: (x, y) => `<circle cx="${x}" cy="${y}" r="9"/>`,
    Patron: (x, y) => `<path d="M${x} ${y - 19}L${x + 17} ${y - 9}L${x + 17} ${y + 9}L${x} ${y + 19}L${x - 17} ${y + 9}L${x - 17} ${y - 9}Z"/>`,
};


// Each structure, with data-o="team:id" so a timeline can mark it fallen. The Weakened Patron stands
// where the Patron does, so only the Patron is drawn.
function structuresSvg() {

    return MAP.objectives.filter((o) => GLYPH[o.name]).map((o) => {

        const x = Math.round(o.x * W), y = Math.round(o.y * W);
        return `<g class="sb-obj o${o.team} k-${o.name.replace(/\s/g, "").toLowerCase()}" data-o="${o.team}:${o.id}">` +
            `<title>${esc(TEAMS[o.team])} ${esc(o.name)}</title>${GLYPH[o.name](x, y)}<path class="x" d="M${x - 11} ${y - 11}L${x + 11} ${y + 11}M${x + 11} ${y - 11}L${x - 11} ${y + 11}"/></g>`;

    }).join("");

}


// a faint survey grid under the ground, one square per tenth of the width
const gridSvg = () => {

    let d = "";
    for(let x = 100; x < W; x += 100)
        d += `M${x} 0V${H}`;
    for(let y = 100; y < H; y += 100)
        d += `M0 ${y}H${W}`;
    return `<path class="sb-grid" d="${d}"/>`;

};


function mapSvg(id, tokens) {

    const boss = MAP.boss ? `<g class="sb-boss"><title>Mid Boss</title><circle cx="${X(MAP.boss.x)}" cy="${X(MAP.boss.y)}" r="22"/>` +
        `<circle class="in" cx="${X(MAP.boss.x)}" cy="${X(MAP.boss.y)}" r="9"/></g>` : "";
    const side = `<text class="sb-side s1" x="18" y="36">${esc(TEAMS[1])}</text><text class="sb-side s0" x="18" y="${H - 18}">${esc(TEAMS[0])}</text>`;
    return `<svg class="sb-map" viewBox="0 0 ${W} ${H}" role="img" aria-label="Strategy board map">` +
        `<defs><clipPath id="sbc-${id}" clipPathUnits="objectBoundingBox"><circle cx="0.5" cy="0.5" r="0.5"/></clipPath>` +
        INKS.map(([k]) => `<marker id="sba-${id}-${k}" class="ink-${k}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker>`).join("") +
        `</defs><rect class="bg" width="${W}" height="${H}"/>${gridSvg()}<g class="sb-ground">${groundSvg()}</g>` +
        `<line class="sb-half" x1="0" x2="${W}" y1="${X(MAP.boss?.y ?? MAP.aspect / 2)}" y2="${X(MAP.boss?.y ?? MAP.aspect / 2)}"/>` +
        structuresSvg() + boss + side + `<g class="sb-ink"></g><g class="sb-toks">${tokens.map((t, i) => tokenSvg(id, t, i)).join("")}</g></svg>`;

}


function tokenSvg(id, t, i) {

    const x = (t.x * W).toFixed(1), y = (t.y * W).toFixed(1);
    return `<g class="sb-tok t${t.team}${t.marked ? " marked" : ""}" data-i="${i}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${esc(`${t.label || t.name || "Hero"}, ${TEAMS[t.team]}`)}"><title>${esc(t.label || t.name || "")}</title>` +
        `<circle class="hit" r="${TOKEN_R + 14}"/>${t.marked ? `<circle class="mark" r="${TOKEN_R + 9}"/>` : ""}<circle class="ring" r="${TOKEN_R}"/>` +
        `<text class="ini" dy="0.36em">${esc(initials(t.name))}</text>` + (t.icon ? portrait(id, t.icon) : "") +
        `<text class="cd" y="${TOKEN_R + 26}"></text></g>`;

}


// a hero's portrait in the token; a picture that fails to load leaves the hero's initials
const portrait = (id, icon) => `<image href="${esc(icon)}" x="${-TOKEN_R + 4}" y="${-TOKEN_R + 4}" width="${(TOKEN_R - 4) * 2}" height="${(TOKEN_R - 4) * 2}" ` +
    `clip-path="url(#sbc-${id})" preserveAspectRatio="xMidYMin slice" onerror="this.remove()"/>`;
const initials = (name) => String(name || "?").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();


function toolsHtml(extra = "") {

    return `<div class="sb-tools" role="toolbar" aria-label="Board tools">` +
        `<div class="sb-group">${TOOLS.map(([k, label, icon], i) => `<button type="button" class="sb-tool${i ? "" : " on"}" data-tool="${k}" aria-pressed="${i ? "false" : "true"}" title="${label}"><i aria-hidden="true">${icon}</i><span>${label}</span></button>`).join("")}</div>` +
        `<div class="sb-group sb-inks">${INKS.map(([k, label], i) => `<button type="button" class="sb-swatch ink-${k}${i ? "" : " on"}" data-ink="${k}" aria-pressed="${i ? "false" : "true"}" aria-label="${esc(label)} ink" title="${esc(label)}"></button>`).join("")}</div>` +
        `<div class="sb-group"><button type="button" class="sb-act" data-act="undo">Undo</button><button type="button" class="sb-act" data-act="clear">Clear ink</button>${extra}</div></div>`;

}


// ------------------------------------------------------------ #/board

// Default lineup: each team in a row in front of its own spawn.
function lineup(team, n) {

    const b = MAP.base[team], dir = team === 0 ? -1 : 1;
    return Array.from({ length: n }, (_, i) => ({ x: Math.min(0.95, Math.max(0.05, b.x + (i - (n - 1) / 2) * 0.075)), y: b.y + dir * 0.07 }));

}


export function boardView(ctx) {

    const { S, L } = ctx;
    const g = S.general?.groups?.all?.heroes || [];
    const popular = g.filter((h) => S.assets.heroes[h.hero_id]).sort((a, b) => b.matches - a.matches).map((h) => h.hero_id);
    const pool = (popular.length ? popular : Object.keys(S.assets.heroes).map(Number)).slice();
    const heroes = pool.map((h) => ({ id: h, name: L.H(h).name, icon: L.H(h).icon })).sort((a, b) => a.name.localeCompare(b.name));
    const spots = [lineup(0, 6), lineup(1, 6)];
    const tokens = [0, 1].flatMap((team) => spots[team].map((p, i) => {

        const h = pool[team * 6 + i] ?? pool[i] ?? null;
        return { team, hero: h, name: h != null ? L.H(h).name : "", icon: h != null ? L.H(h).icon : "", ...p };

    }));
    const id = "b" + ++boardSeq;
    BOARDS.set(id, { mode: "free", tokens, heroes: Object.fromEntries(heroes.map((h) => [h.id, h])) });
    const pick = (team) => `<div class="sb-roster r${team}"><h4>${esc(TEAMS[team])}</h4>${tokens.map((t, i) => (t.team !== team ? "" :
        `<select data-tok="${i}" aria-label="${esc(TEAMS[team])} hero ${(i % 6) + 1}">${heroes.map((h) => `<option value="${h.id}"${h.id === t.hero ? " selected" : ""}>${esc(h.name)}</option>`).join("")}</select>`)).join("")}</div>`;
    return `<header class="dl-hero"><p class="kicker">Deadlock · case board</p><h1>Strategy board <span>map &amp; plans</span> ${help("board")}</h1></header>` +
        `<section class="sb sb-free" data-board="${id}">${toolsHtml(`<button type="button" class="sb-act" data-act="reset">Reset heroes</button>`)}` +
        `<div class="sb-stage">${mapSvg(id, tokens)}</div><div class="sb-rosters">${pick(0)}${pick(1)}</div></section>`;

}


// ------------------------------------------------------------ a match's Board tab

// players: [{player_slot, team, hero_id, name, deaths: [{t, dur}]}], from the match view.
// at(slot, t) gives a position in game units (analysis.js pathsOf). objectives / bosses as in the metadata.
// From the match review: mark lists the player slots a finding is about, and note ({label, back}) names
// the finding and links back to it.
export function matchBoard(ctx, { players, at, dur, objectives, bosses, matchId, start, mark = [], note = null }) {

    const { L } = ctx;
    const id = "b" + ++boardSeq;
    const end = Math.max(1, Math.floor(dur));
    const tokens = players.map((p) => ({ team: p.team, hero: p.hero_id, name: L.H(p.hero_id).name, label: p.name ? `${L.H(p.hero_id).name} (${p.name})` : L.H(p.hero_id).name, icon: L.H(p.hero_id).icon, x: -1, y: -1, marked: mark.includes(p.player_slot) }));
    // one position a second per player (NaN where the data has none: dead, or the path doesn't reach)
    const pos = players.map((p) => {

        const a = new Float32Array((end + 1) * 2).fill(NaN);
        for(let t = 0; t <= end; t++) {

            const q = at ? at(p.player_slot, t) : null;
            if(q) {

                const b = toBoard(q);
                a[t * 2] = b.x;
                a[t * 2 + 1] = b.y;

            }

        }
        return a;

    });
    const dead = players.map((p) => (p.deaths || []).map((d) => [d.t, d.t + d.dur]));
    const fell = (objectives || []).filter((o) => o.destroyed_time_s).map((o) => ({ k: `${o.team}:${o.team_objective_id}`, t: o.destroyed_time_s, by: 1 - o.team }));
    const boss = (bosses || []).filter((b) => b.destroyed_time_s).map((b) => ({ t: b.destroyed_time_s, by: b.team }));
    const kills = players.flatMap((p) => (p.deaths || []).map((d) => ({ t: d.t, by: 1 - p.team })));
    BOARDS.set(id, { mode: "match", tokens, pos, dead, fell, boss, kills, end, start: Math.min(end, Math.max(0, Number(start) || 0)), matchId });
    // marks under the timeline: kills on a thin row per team, structures and Mid Bosses taller
    const pc = (t) => ((t / end) * 100).toFixed(2);
    const ticks = kills.map((k) => `<i class="k k${k.by}" style="left:${pc(k.t)}%"></i>`).join("") +
        fell.map((o) => `<i class="o o${o.by}" style="left:${pc(o.t)}%"></i>`).join("") +
        boss.map((b) => `<i class="m m${b.by}" style="left:${pc(b.t)}%"></i>`).join("");
    const minutes = Array.from({ length: Math.floor(end / 300) }, (_, i) => (i + 1) * 300).filter((t) => t < end - 60)
        .map((t) => `<span${t % 600 ? ' class="odd"' : ""} style="left:${pc(t)}%">${mmss(t)}</span>`).join("");
    const time = `<div class="sb-time"><div class="sb-steps"><button type="button" class="sb-play sb-jump" data-jump="-1" aria-label="Previous kill or structure"><i>⏮</i></button>` +
        `<button type="button" class="sb-play" data-act="play" aria-label="Play"><i>▶</i></button>` +
        `<button type="button" class="sb-play sb-jump" data-jump="1" aria-label="Next kill or structure"><i>⏭</i></button></div>` +
        `<div class="sb-track"><input type="range" min="0" max="${end}" step="1" value="${BOARDS.get(id).start}" aria-label="Match time">` +
        `<div class="sb-ticks">${ticks}</div><div class="sb-mins">${minutes}</div></div><output class="sb-clock">${mmss(BOARDS.get(id).start)}</output></div>`;
    const read = `<div class="sb-read"><span class="r0"><b data-r="k0">0</b> ${esc(TEAMS[0])}</span><span class="sb-alive"><b data-r="a0">6</b>–<b data-r="a1">6</b> alive</span>` +
        `<span class="r1">${esc(TEAMS[1])} <b data-r="k1">0</b></span><span class="sb-bossread" data-r="boss"></span><span class="sb-lost" data-r="lost"></span>${help("board")}</div>`;
    // the finding this board was opened from, with the heroes it is about
    const marked = tokens.filter((t) => t.marked);
    const caseLine = note ? `<p class="sb-case"><a href="${note.back}"><i aria-hidden="true">⟵</i>${esc(note.label)}</a>` +
        `<span>${mmss(BOARDS.get(id).start)}</span>${marked.length ? `<span class="who">${marked.map((t) => `<b class="t${t.team}">${esc(t.label)}</b>`).join("")}</span>` : ""}</p>` : "";
    return `<section class="sb sb-match" data-board="${id}">${toolsHtml(`<button type="button" class="sb-act" data-act="take">To strategy board</button>`)}` +
        caseLine + time + read + `<div class="sb-stage">${mapSvg(id, tokens)}</div></section>`;

}


// ------------------------------------------------------------ in the browser

export function mountBoards(root) {

    for(const el of root.querySelectorAll?.("[data-board]") || []) {

        const B = BOARDS.get(el.dataset.board);
        if(B && !el.dataset.live) {

            el.dataset.live = "1";
            mount(el, B);

        }

    }

}


function loadSaved() {

    try {

        return JSON.parse(localStorage.getItem(SAVE) || "null");

    }
    catch {

        return null;

    }

}


const cleanInk = (list) => (Array.isArray(list) ? list.filter((m) => m && Array.isArray(m.p) && m.p.length && INKS.some(([k]) => k === m.c)) : []);


// Ink drawn on match boards, by match id; the newest MATCH_KEEP matches are kept.
const MATCH_SAVE = "dl-board-matches-v1";
const MATCH_KEEP = 20;


function loadMatchInk(matchId) {

    try {

        return JSON.parse(localStorage.getItem(MATCH_SAVE) || "{}")?.[matchId]?.ink || [];

    }
    catch {

        return [];

    }

}


function saveMatchInk(matchId, ink) {

    let all = {};
    try {

        all = JSON.parse(localStorage.getItem(MATCH_SAVE) || "{}") || {};

    }
    catch {}
    delete all[matchId];
    if(ink.length)
        all[matchId] = { ink, at: Date.now() };
    const keep = Object.entries(all).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, MATCH_KEEP);
    localStorage.setItem(MATCH_SAVE, JSON.stringify(Object.fromEntries(keep)));

}


function mount(el, B) {

    const svg = el.querySelector(".sb-map");
    const inkLayer = svg.querySelector(".sb-ink");
    const toks = [...svg.querySelectorAll(".sb-tok")];
    const id = el.dataset.board;
    let tool = "move", color = "silver";
    let ink = [];
    const tokens = B.tokens.map((t) => ({ ...t }));

    const save = () => {

        try {

            if(B.mode === "free")
                localStorage.setItem(SAVE, JSON.stringify({ toks: tokens.map((t) => ({ h: t.hero, x: +t.x.toFixed(4), y: +t.y.toFixed(4) })), ink }));
            else if(B.matchId)
                saveMatchInk(B.matchId, ink);

        }
        catch {}

    };
    const place = (i) => {

        const t = tokens[i], g = toks[i];
        g.style.display = t.x < 0 ? "none" : "";
        if(t.x >= 0)
            g.setAttribute("transform", `translate(${(t.x * W).toFixed(1)} ${(t.y * W).toFixed(1)})`);

    };
    const setHero = (i, h) => {

        const info = B.heroes?.[h];
        if(!info)
            return;
        Object.assign(tokens[i], { hero: info.id, name: info.name, icon: info.icon });
        toks[i].querySelector("image")?.remove();
        if(info.icon)
            toks[i].querySelector(".ini").insertAdjacentHTML("afterend", portrait(id, info.icon));
        toks[i].querySelector(".ini").textContent = initials(info.name);
        toks[i].querySelector("title").textContent = info.name;

    };
    const drawInk = () => {

        inkLayer.innerHTML = ink.map((m, i) => {

            const pts = m.p.map(([x, y]) => `${(x * W).toFixed(1)} ${(y * W).toFixed(1)}`);
            if(m.k === "pin") {

                const [x, y] = pts[0].split(" ").map(Number);
                return `<g class="sb-pin ink-${m.c}" data-m="${i}"><circle cx="${x}" cy="${y}" r="20"/><circle class="dot" cx="${x}" cy="${y}" r="4"/>` +
                    `<path d="M${x - 30} ${y}H${x - 12}M${x + 12} ${y}H${x + 30}M${x} ${y - 30}V${y - 12}M${x} ${y + 12}V${y + 30}"/></g>`;

            }
            if(m.k === "arrow")
                return `<path class="sb-line ink-${m.c}" data-m="${i}" d="M${pts[0]}L${pts[pts.length - 1]}" marker-end="url(#sba-${id}-${m.c})"/>`;
            return `<path class="sb-line ink-${m.c}" data-m="${i}" d="M${pts.join("L")}"/>`;

        }).join("");

    };

    // a saved free board
    if(B.mode === "free") {

        const s = loadSaved();
        if(s && Array.isArray(s.toks) && s.toks.length === tokens.length) {

            s.toks.forEach((t, i) => {

                if(isFinite(t.x) && isFinite(t.y))
                    Object.assign(tokens[i], { x: t.x, y: t.y });
                if(t.h != null && B.heroes[t.h])
                    setHero(i, t.h);
                const sel = el.querySelector(`select[data-tok="${i}"]`);
                if(sel && t.h != null)
                    sel.value = String(t.h);

            });
            tokens.forEach((_, i) => place(i));

        }
        if(s && Array.isArray(s.ink))
            ink = cleanInk(s.ink);
        drawInk();

    }
    // a match board keeps the ink drawn on it, so leaving the tab and coming back loses nothing
    else if(B.matchId) {

        ink = cleanInk(loadMatchInk(B.matchId));
        drawInk();

    }

    // the mark nearest the point goes, if one passes within ERASE_NEAR of it (by its points and segments)
    const eraseAt = (x, y) => {

        const seg = ([ax, ay], [bx, by]) => {

            const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
            const k = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
            return Math.hypot(x - ax - k * dx, y - ay - k * dy);

        };
        let best = -1, near = ERASE_NEAR;
        ink.forEach((m, i) => {

            const pts = m.k === "arrow" ? [m.p[0], m.p[m.p.length - 1]] : m.p;
            const d = pts.length === 1 ? Math.hypot(x - pts[0][0], y - pts[0][1]) : Math.min(...pts.slice(1).map((q, j) => seg(pts[j], q)));
            if(d < near) {

                near = d;
                best = i;

            }

        });
        if(best >= 0) {

            ink.splice(best, 1);
            drawInk();

        }

    };

    // pointer position in map units, then as 0..1 across
    const pt = (e) => {

        const m = svg.getScreenCTM();
        if(!m)
            return [0, 0];
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
        return [Math.max(0, Math.min(W, p.x)) / W, Math.max(0, Math.min(H, p.y)) / W];

    };
    let drag = null;
    svg.addEventListener("pointerdown", (e) => {

        if(e.button > 0)
            return;
        const [x, y] = pt(e);
        const tok = e.target.closest(".sb-tok");
        if(tool === "move" && tok) {

            const i = Number(tok.dataset.i);
            drag = { kind: "tok", i, dx: tokens[i].x - x, dy: tokens[i].y - y };
            tok.classList.add("held");
            tok.parentNode.appendChild(tok); // on top of the others

        }
        else if(tool === "pen" || tool === "arrow") {

            ink.push({ k: tool, c: color, p: [[x, y], [x, y]] });
            drag = { kind: "ink" };
            drawInk();

        }
        else if(tool === "pin") {

            ink.push({ k: "pin", c: color, p: [[x, y]] });
            drawInk();
            save();

        }
        else if(tool === "erase") {

            eraseAt(x, y);
            drag = { kind: "erase" };

        }
        if(drag) {

            svg.setPointerCapture(e.pointerId);
            e.preventDefault();

        }

    });
    svg.addEventListener("pointermove", (e) => {

        if(!drag)
            return;
        const [x, y] = pt(e);
        if(drag.kind === "tok") {

            const t = tokens[drag.i];
            t.x = Math.max(0, Math.min(1, x + drag.dx));
            t.y = Math.max(0, Math.min(MAP.aspect, y + drag.dy));
            place(drag.i);

        }
        else if(drag.kind === "ink") {

            const m = ink[ink.length - 1];
            if(m.k === "arrow")
                m.p[1] = [x, y];
            else {

                const [px, py] = m.p[m.p.length - 1];
                if(Math.hypot(x - px, y - py) > 0.004)
                    m.p.push([x, y]);

            }
            drawInk();

        }
        else if(drag.kind === "erase") {

            // erase whatever the pointer passes over while held
            eraseAt(x, y);

        }

    });
    const up = () => {

        if(!drag)
            return;
        if(drag.kind === "tok")
            toks[drag.i].classList.remove("held");
        if(drag.kind === "ink") {

            const m = ink[ink.length - 1];
            // a tap with the pen or arrow leaves nothing
            const [a, b] = [m.p[0], m.p[m.p.length - 1]];
            if(m.p.length <= 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01)
                ink.pop();
            drawInk();

        }
        drag = null;
        save();

    };
    svg.addEventListener("pointerup", up);
    // a focused token moves with the arrow keys (Shift for bigger steps)
    svg.addEventListener("keydown", (e) => {

        const tok = e.target.closest?.(".sb-tok");
        const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if(!tok || !dir)
            return;
        e.preventDefault();
        const i = Number(tok.dataset.i), t = tokens[i], k = e.shiftKey ? 0.04 : 0.01;
        if(t.x < 0)
            return;
        t.x = Math.max(0, Math.min(1, t.x + dir[0] * k));
        t.y = Math.max(0, Math.min(MAP.aspect, t.y + dir[1] * k));
        place(i);
        save();

    });
    svg.addEventListener("pointercancel", up);

    el.querySelector(".sb-tools").addEventListener("click", (e) => {

        const b = e.target.closest("button");
        if(!b)
            return;
        if(b.dataset.tool) {

            tool = b.dataset.tool;
            for(const x of el.querySelectorAll("[data-tool]")) {

                x.classList.toggle("on", x === b);
                x.setAttribute("aria-pressed", String(x === b));

            }
            el.dataset.tool = tool;

        }
        else if(b.dataset.ink) {

            color = b.dataset.ink;
            for(const x of el.querySelectorAll("[data-ink]")) {

                x.classList.toggle("on", x === b);
                x.setAttribute("aria-pressed", String(x === b));

            }

        }
        else if(b.dataset.act === "undo") {

            ink.pop();
            drawInk();
            save();

        }
        else if(b.dataset.act === "clear") {

            ink = [];
            drawInk();
            save();

        }
        else if(b.dataset.act === "reset") {

            B.tokens.forEach((t, i) => {

                Object.assign(tokens[i], { x: t.x, y: t.y });
                setHero(i, t.hero);
                const sel = el.querySelector(`select[data-tok="${i}"]`);
                if(sel)
                    sel.value = String(t.hero);
                place(i);

            });
            save();

        }
        else if(b.dataset.act === "take") {

            // this moment, with its ink, becomes the free board's state
            const live = tokens.map((t) => ({ h: t.hero, x: t.x >= 0 ? +t.x.toFixed(4) : null, y: t.y >= 0 ? +t.y.toFixed(4) : null }));
            const free = [0, 1].flatMap((team) => live.filter((_, i) => tokens[i].team === team).slice(0, 6));
            const spots = [lineup(0, 6), lineup(1, 6)].flat();
            try {

                localStorage.setItem(SAVE, JSON.stringify({ toks: free.map((t, i) => (t.x == null ? { ...t, x: spots[i].x, y: spots[i].y } : t)), ink }));

            }
            catch {}
            location.hash = href("board");

        }

    });
    el.dataset.tool = tool;

    el.addEventListener("change", (e) => {

        const s = e.target.closest("select[data-tok]");
        if(s) {

            setHero(Number(s.dataset.tok), Number(s.value));
            save();

        }

    });

    if(B.mode === "match")
        timeline(el, B, tokens, toks, place);

}


// The match timeline: every player where they stood at that second, the dead faded at the spot they
// fell with their respawn countdown, fallen structures crossed out, kills and Mid Bosses so far.
function timeline(el, B, tokens, toks, place) {

    const range = el.querySelector(".sb-time input");
    const clock = el.querySelector(".sb-clock");
    const play = el.querySelector('.sb-play[data-act="play"]');
    // moments worth stopping at: every kill (the second before it) and every structure or Mid Boss taken
    const events = [...new Set([...B.kills.map((k) => k.t - 1), ...B.fell.map((o) => o.t), ...B.boss.map((b) => b.t)].map(Math.round).filter((t) => t >= 0 && t <= B.end))].sort((a, b) => a - b);
    const objs = [...el.querySelectorAll(".sb-obj")];
    const read = (k) => el.querySelector(`[data-r="${k}"]`);
    const last = (i, t) => {

        // the last position the data gives at or before t (a death's spot, for the dead)
        const a = B.pos[i];
        for(let s = Math.min(B.end, t); s >= Math.max(0, t - 120); s--)
            if(!isNaN(a[s * 2]))
                return [a[s * 2], a[s * 2 + 1]];
        return null;

    };
    const show = (t) => {

        t = Math.max(0, Math.min(B.end, Math.round(t)));
        range.value = t;
        clock.textContent = mmss(t);
        const alive = [0, 0], lost = [];
        tokens.forEach((tk, i) => {

            const d = B.dead[i].find(([a, b]) => t >= a && t < b);
            const q = last(i, d ? Math.round(d[0]) : t);
            tk.x = q ? q[0] : -1;
            tk.y = q ? q[1] : -1;
            place(i);
            // the dead go under the living, so a death spot never hides a live hero
            if(!!d !== toks[i].classList.contains("dead"))
                d ? toks[i].parentNode.prepend(toks[i]) : toks[i].parentNode.append(toks[i]);
            toks[i].classList.toggle("dead", !!d);
            toks[i].querySelector(".cd").textContent = d ? Math.ceil(d[1] - t) + "s" : "";
            if(!d)
                alive[tk.team]++;
            if(!q)
                lost.push(tk.name);

        });
        read("lost").textContent = lost.length ? `No position: ${lost.join(", ")}` : "";
        for(const g of objs)
            g.classList.toggle("down", B.fell.some((o) => o.k === g.dataset.o && o.t <= t));
        const k = [0, 1].map((team) => B.kills.filter((x) => x.by === team && x.t <= t).length);
        read("k0").textContent = k[0];
        read("k1").textContent = k[1];
        read("a0").textContent = alive[0];
        read("a1").textContent = alive[1];
        const boss = B.boss.filter((b) => b.t <= t);
        read("boss").textContent = boss.length ? `Mid Boss: ${boss.map((b) => `${TEAMS[b.by]} ${mmss(b.t)}`).join(", ")}` : "";

    };
    range.addEventListener("input", () => {

        stop();
        show(Number(range.value));

    });
    let raf = 0, from = 0, t0 = 0;
    const SPEED = 12; // match seconds a real second
    const step = (now) => {

        if(!el.isConnected)
            return stop();
        const t = t0 + ((now - from) / 1000) * SPEED;
        show(t);
        if(t >= B.end)
            return stop();
        raf = requestAnimationFrame(step);

    };
    function stop() {

        cancelAnimationFrame(raf);
        raf = 0;
        play.classList.remove("on");
        play.setAttribute("aria-label", "Play");
        play.querySelector("i").textContent = "▶";

    }
    for(const b of el.querySelectorAll("[data-jump]"))
        b.addEventListener("click", () => {

            stop();
            const now = Number(range.value), dir = Number(b.dataset.jump);
            const to = dir > 0 ? events.find((t) => t > now) : [...events].reverse().find((t) => t < now);
            show(to ?? (dir > 0 ? B.end : 0));

        });
    play.addEventListener("click", () => {

        if(raf)
            return stop();
        t0 = Number(range.value) >= B.end ? 0 : Number(range.value);
        from = performance.now();
        play.classList.add("on");
        play.setAttribute("aria-label", "Pause");
        play.querySelector("i").textContent = "❚❚";
        raf = requestAnimationFrame(step);

    });
    show(B.start);

}
