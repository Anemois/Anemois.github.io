// AneZ: a roguelike dive into a drowned foundry, alone or with a partner. Each diver
// salvages scrap for the Workshop, and when one falls the next of the line takes over.
// This file ties the dock, the dive, the view, the keys and the co-op link together.
import {createSound} from "../../lib/sound.js";
import {createRun, step, choose, settle, snapshot, rebuild, STEP} from "./sim.js";
import {WEAPONS, WEAPON_TEXT, RELICS, WINGS, KEEPERS} from "./world.js";
import {loadLegacy, storeLegacy, makeDiver, bank, buy, checkDiver, CLASSES} from "./legacy.js";
import {FOES} from "./foes.js";
import {KEEPERS as KEEPER_BODIES} from "./bosses.js";
import {createNetwork} from "./network.js";
import {createView} from "./view.js";
import {drawAtlas} from "./atlas.js";
import {drawTitle, drawWordmark} from "./title-art.js";
import {drawEnemy} from "./actors.js";
import {dockHtml} from "./dock.js";

const JOURNAL = [
    ["rigger","Watch the hook. Strike as it flashes gold to clash and leave the rigger open, or dash straight through its lunge to riposte."],
    ["moth","Cut its embers to send them back. Deeper in, each moth spits a fan of them."],
    ["sludge","It squats before every hop. Step aside, then cut it as it lands."],
    ["driver","Light cuts can't stop its hammer once it rises. Jump the ground waves, vault off its helmet, or hit it from behind."],
    ["lamp","Bolted to the rock. Cut its shots back at it, or reach it with a tool."],
    ["wisp","Drifts through walls toward you. One clean cut ends it."],
    ["hatch","Its hatch-cover shield turns cuts from the front. Get behind it, vault onto it, or break the shield with a finisher."],
    ["crab","Keeps its distance and lobs bombs. Close in fast: its bombs hurt its friends too."],
    ["mimic","Not every chest is a chest. It wakes when you come close, and it is worth a fortune."],
    ["sexton","Leap its bell hammer's ground waves. At half health it charges twice in a row."],
    ["widow","Cut her embers back, and step out of the marked column when she dives. At half health she calls moths."],
    ["saint","Stand between the falling cinders, and watch for the charge that follows them."]
];
// What felled a diver, when it was not a foe.
const CAUSES = {spikes:"the spikes", fall:"a fall", grate:"a furnace grate", crab:"a bomb", ember:"an ember",
    wave:"a ground wave", column:"falling cinders", bomb:"a bomb"};
const KEYS = {
    ArrowLeft:"left", KeyA:"left", ArrowRight:"right", KeyD:"right", Space:"jump", KeyW:"jump", ArrowUp:"jump",
    KeyE:"use", KeyS:"drop", ArrowDown:"drop", KeyJ:"attack", KeyZ:"attack", KeyK:"dash", KeyX:"dash", ShiftLeft:"dash",
    KeyL:"tool", KeyC:"tool"
};
const TAPS = ["use","jump","drop","dash","strike","tool"];
const button = (action, label, gold = false) =>
    '<button data-action="' + action + '"' + (gold ? ' class="az-gold"' : '') + '>' + label + '</button>';


function foeName(kind){

    const wing = WINGS.findIndex(w => w.keeper === kind);
    if(wing >= 0)
        return KEEPERS[wing];
    return FOES[kind] ? "a " + FOES[kind].name : CAUSES[kind] || "the Works";

}


export function init(container){

    const root = container.querySelector(".anez");
    const $ = selector => root.querySelector(selector);
    const field = $(".az-field"), cover = $(".az-cover"), overlay = $(".az-overlay"), box = $(".az-panel");
    const pauseButton = $(".az-tools [data-action=pause]");
    const body = $(".az-body"), sound = createSound(), view = createView(field,sound);
    const legacy = loadLegacy();
    let state = null, screen = "title", slot = 0, paused = false, audible = true, page = 0, wing = 0;
    let partner = null, banked = -1;
    let pending = 0, frameId = 0, previousTime = 0, accumulator = 0, wireTime = 0;
    let remote = {}, remoteAt = 0, outbox = [], lastUi = "", visible = true;
    const held = new Map(), taps = new Set();
    sound.setVolume("master",.42);

    drawTitle($(".az-title-art"));
    drawWordmark($(".az-wordmark"));

    const net = createNetwork({
        accepting:() => !state && (screen === "lobby" || screen === "dock"),
        status, code:() => lobby(),
        connected(host){

            partner = null;
            dock();
            if(!host)
                sendDiver();

        },
        roomClosed(reason){

            if(!state && !net.ready)
                coop(reason);

        },
        lost(host, wasReady){

            partner = null;
            if(host && state){

                // The partner left: the dive goes on alone.
                state.players.splice(1);
                if(state.phase === "reward"){

                    state.choices.splice(1);
                    state.offers.splice(1);
                    settle(state);

                }
                remote = {};
                syncUi();
                return;

            }
            if(!host && state && state.phase !== "lost" && state.phase !== "won"){

                // The host is gone: the dive ends here, and what was salvaged is kept.
                state.phase = "lost";
                state.abandoned = true;
                keep();
                lastUi = "";
                syncUi();
                return;

            }
            if(host && net.code && !state){

                if(screen === "dock") dock();
                else lobby();
                return;

            }
            if(!state)
                coop(wasReady ? "Your partner left the room." : "Could not enter this AneZ room. Check the code and try again.");

        },
        message(type, data){

            if(net.role === "guest"){

                if(type !== "state" || !data?.state || !Array.isArray(data.state.players) || !data.state.players[1])
                    return;
                // Back at the dock, a guest ignores the host's last word on the dive it left.
                if(!state && ["lost","won"].includes(data.state.phase))
                    return;
                slot = 1;
                const next = rebuild(data.state,state);
                view.snapshot(state,next);
                state = next;
                paused = data.paused;
                view.effects(data.events || []);
                if(state.phase === "lost" || state.phase === "won")
                    keep();
                syncUi();
                schedule();
                return;

            }
            if(type === "diver"){

                partner = checkDiver(data?.diver);
                if(screen === "dock")
                    dock(false);
                return;

            }
            if(!state || data?.seed !== state.seed || data?.arrival !== state.arrival)
                return;
            if(type === "input" && !paused && state.phase === "play"){

                remote = {
                    down:data.down === true, axis:[-1,1].includes(data.axis) ? data.axis : 0, attack:data.attack === true,
                    jumpHeld:data.jumpHeld === true
                };
                for(const tap of TAPS)
                    remote[tap] = remote[tap] || data[tap] === true;
                remoteAt = performance.now();

            }
            else if(type === "choice"){

                choose(state,1,data.key);
                syncUi();
                broadcast();

            }
            else if(type === "pause" && state.phase === "play")
                setPaused(!paused);

        }
    });

    function panel(name, eyebrow, heading, html, wide = false, focus = true){

        screen = name;
        cover.inert = true;
        field.inert = true;
        overlay.hidden = false;
        box.classList.toggle("az-wide",wide);
        $(".az-eyebrow").textContent = eyebrow;
        $("#az-panel-heading").textContent = heading;
        body.innerHTML = html;
        if(focus)
            $("#az-panel-heading").focus({preventScroll:true});

    }

    function status(note){

        const line = $(".az-status");
        if(line)
            line.textContent = note;

    }
    field.inert = true;

    function cleanInput(){

        held.clear();
        taps.clear();

    }

    function title(){

        pending++;
        net.stop();
        state = null;
        partner = null;
        slot = 0;
        remote = {};
        outbox = [];
        paused = false;
        lastUi = "";
        cleanInput();
        screen = "title";
        field.style.filter = "";
        cover.hidden = false;
        cover.inert = false;
        field.inert = true;
        overlay.hidden = true;
        $(".az-touch").hidden = pauseButton.hidden = true;
        $('[data-action="solo"]').focus({preventScroll:true});

    }

    function coop(note = ""){

        title();
        panel("coop","Two-player co-op","Dive together",
            '<p>Host a room and share its four-character code, or enter your partner’s code below. Each of you brings a diver from your own dock.</p>' +
            '<div class="az-actions">' + button("host","Host a room",true) + '</div>' +
            '<form><input maxlength="4" required minlength="4" pattern="[A-Za-z0-9]{4}" placeholder="CODE" aria-label="AneZ room code" autocomplete="off" spellcheck="false"><button type="submit">Join room</button></form>' +
            '<p class="az-status" role="status"></p>' + button("title","Back"));
        status(note);

    }

    async function connect(host, code){

        const id = ++pending;
        panel("lobby","Two-player co-op",host ? "Opening room" : "Joining room",
            '<p class="az-status" role="status">Contacting the room server…</p>' + button("title","Cancel"));
        try{

            if(host)
                await net.host();
            else
                await net.join(code);

        }
        catch(error){

            if(id === pending)
                coop(error.message || "The room server could not be reached.");

        }

    }

    function lobby(){

        panel("lobby","Two-player co-op","Room open",
            (net.code ? '<span class="az-kicker">Room code</span><strong class="az-room-code"></strong>' : '') +
            '<p class="az-status" role="status">Share this code with your partner.</p><div class="az-actions">' + button("title","Leave room") + '</div>');
        if($(".az-room-code"))
            $(".az-room-code").textContent = net.code;

    }

    function myDiver(){

        return makeDiver(legacy,legacy.heirs[legacy.pick] || legacy.heirs[0]);

    }

    function sendDiver(){

        if(net.role === "guest" && net.ready)
            net.send("diver",{diver:myDiver()});

    }

    // The dock: who dives next, the Workshop, and how deep the lift goes.
    function dock(focus = true){

        const together = net.ready, host = net.role === "host";
        wing = Math.min(wing,legacy.lifts);
        const note = !together ? "" : host ? (partner ? partner.heir.title + " is ready to dive with you." : "Waiting for your partner to choose a diver…") :
            "Choose your diver. Your partner starts the dive.";
        const scroll = box.scrollTop, list = $(".az-workshop")?.scrollTop || 0;
        panel("dock","Generation " + legacy.generation + (legacy.tide ? " · Tide " + legacy.tide : "") +
            (legacy.wins ? " · " + legacy.wins + (legacy.wins === 1 ? " win" : " wins") : ""),"The Salvage Dock",
            dockHtml(legacy,wing,note,!together || host && Boolean(partner),!together || host),true,focus);
        box.scrollTop = scroll;
        if($(".az-workshop"))
            $(".az-workshop").scrollTop = list;

    }

    function journal(){

        const [kind,entry] = JOURNAL[page];
        const keeper = KEEPER_BODIES[kind];
        const name = keeper ? foeName(kind) : FOES[kind].name;
        panel("journal","Crew manifest · " + (page+1) + " / " + JOURNAL.length,name,
            '<canvas class="az-plate" width="132" height="132" aria-label="Creature illustration"></canvas>' +
            '<p></p><div class="az-actions az-journal-nav">' + button("prev","Previous") + button("next","Next") + button("title","Close") + '</div>');
        body.querySelector("p").textContent = entry;
        const size = keeper || FOES[kind];
        const fit = Math.min(92/size.w,100/size.h);
        const w = size.w*fit, h = size.h*fit;
        drawEnemy($(".az-plate").getContext("2d"),{kind,x:(132-w)/2,y:118-h,w,h,face:1,hp:1,maxHp:1,mode:"idle",move:"",
            hit:0,id:page+1,phase:0,timer:1,boss:Boolean(keeper),guard:1,grounded:true,vx:0},0);

    }

    function start(){

        const divers = [myDiver()];
        if(net.ready){

            if(net.role !== "host" || !partner)
                return;
            divers.push(partner);
            // The partner brings a new diver to the next dive.
            partner = null;

        }
        slot = 0;
        const seed = crypto.getRandomValues(new Uint32Array(1))[0];
        state = createRun(seed,divers,Math.min(wing,legacy.lifts),legacy.tide);
        paused = false;
        cleanInput();
        remote = {};
        outbox = [];
        accumulator = wireTime = 0;
        lastUi = "";
        previousTime = performance.now();
        syncUi();
        broadcast();
        schedule();

    }

    // A finished dive: its scrap goes home, once, whether it ended well or not.
    function keep(){

        if(!state || banked === state.seed)
            return;
        banked = state.seed;
        const me = state.players[slot];
        bank(legacy,{scrap:state.purse, name:me.heir.name, lifts:state.lifts, wing:state.wing, kills:state.kills,
            won:state.phase === "won", lost:state.phase === "lost" && !state.abandoned});

    }

    function abandon(){

        if(net.role === "guest"){

            keep();
            title();
            return;

        }
        state.phase = "lost";
        state.abandoned = true;
        paused = false;
        keep();
        broadcast();
        syncUi();

    }

    function setPaused(value){

        paused = value;
        cleanInput();
        remote = {};
        syncUi();
        broadcast();

    }

    function togglePause(){

        if(state?.phase !== "play")
            return;
        if(net.role === "guest")
            net.send("pause",stamp());
        else
            setPaused(!paused);

    }

    function stamp(){

        return {seed:state.seed, room:state.room, arrival:state.arrival};

    }

    function broadcast(){

        if(net.role !== "host" || !net.ready || net.busy || !state || state.players.length < 2)
            return;
        net.send("state",{state:snapshot(state),paused,events:outbox});
        outbox = [];

    }

    function syncUi(){

        if(!state)
            return;
        cover.hidden = true;
        const mine = state.players[slot];
        const playing = state.phase === "play" && !paused;
        const grey = mine?.heir.traits.includes("grey") ? "grayscale(1)" : "";
        if(field.style.filter !== grey)
            field.style.filter = grey;
        $(".az-touch").hidden = !playing;
        pauseButton.hidden = !playing;
        const key = [state.seed,state.arrival,state.phase,paused,state.choices?.[slot],net.role,state.players.length].join("/");
        if(key === lastUi)
            return;
        lastUi = key;
        cleanInput();
        if(playing){

            screen = "play";
            field.inert = false;
            overlay.hidden = true;
            field.focus({preventScroll:true});
            return;

        }
        if(paused && state.phase === "play")
            pausePanel(mine);
        else if(state.phase === "reward")
            rewardPanel();
        else
            endPanel(mine);

    }

    function pausePanel(mine){

        const relics = mine.relics.map(r => "<li><b>" + RELICS[r][0] + "</b> " + RELICS[r][1] + "</li>").join("") ||
            "<li>No relics yet. Shrines, gold chests and keepers hold them.</li>";
        panel("pause",WINGS[state.wing].name + " · " + state.visited.length + " of " + state.nodes.length + " rooms seen","Map",
            '<canvas class="az-atlas" width="500" height="190" aria-label="Map of the rooms seen so far"></canvas>' +
            '<div class="az-legend"><span><b>■</b> You</span><span>× Keeper</span><span>+ Tool crib</span><span>≈ Pump</span><span>✦ Shrine</span><span>◆ Strongroom</span></div>' +
            "<p><b>" + mine.heir.title + "</b>, " + CLASSES[mine.heir.cls].name.toLowerCase() + " with the " + WEAPONS[mine.weapon].name.toLowerCase() +
            ". " + Math.floor(state.purse) + " scrap salvaged so far.</p>" +
            '<ul class="az-relics">' + relics + "</ul>" +
            '<div class="az-actions">' + button("pause","Resume",true) + button("abandon",net.role === "guest" ? "Leave the dive" : "Surface and end the dive") + "</div>");
        drawAtlas($(".az-atlas").getContext("2d"),state,0,0,500,190);

    }

    function rewardPanel(){

        const picked = state.choices[slot] !== null;
        const options = (state.offers[slot] || []).map(key => {

            const [name,text] = WEAPONS[key] ? [WEAPONS[key].name,WEAPON_TEXT[key]] : RELICS[key];
            return '<button data-pick="' + key + '"><strong>' + name + "</strong><small>" + text + "</small></button>";

        }).join("");
        const titles = {chest:"A gold chest", crib:"The tool crib", shrine:"A relic shrine", keeper:"The keeper’s hoard"};
        panel("reward",WINGS[state.wing].name,titles[state.rewardKind] || "Choose",
            picked ? "<p>Waiting for your partner to choose.</p>" :
            "<p>" + (state.rewardKind === "crib" ? "Swap your blade, or take a relic." : "Take one relic for the rest of this dive.") +
            '</p><div class="az-offers">' + options + "</div>");

    }

    function endPanel(mine){

        const won = state.phase === "won";
        const fate = won ? "broke the last keeper of the Works." :
            state.abandoned ? "came back up the lift." :
            mine.hp ? "made it out." : "was felled by " + foeName(mine.slainBy) + " in " + WINGS[state.wing].name + ".";
        panel("end",won ? "The Works fall quiet" : WINGS[state.wing].name,won ? "Victory" : mine.hp ? "Back to the surface" : mine.heir.title + " is lost",
            "<p>" + mine.heir.title + " " + fate + "</p><p><b>" + Math.floor(state.purse) + " scrap</b> went into the hold · " +
            state.rooms + " rooms · " + state.kills + " foes.</p>" +
            (won ? "<p>The tide rises: the Works grow harder, and their scrap richer.</p>" : "") +
            (state.abandoned || won ? "<p>" + mine.heir.title + " will be waiting at the dock.</p>" : "<p>The next of the line is waiting at the dock.</p>") +
            '<div class="az-actions">' + button("dock","To the dock",true) + button("title","Title screen") + "</div>");

    }

    root.addEventListener("click", event => {

        const target = event.target.closest("button");
        if(!target)
            return;
        sound.unlock();
        const {pick, heir, buy: upgrade, wing: lift} = target.dataset;
        if(pick && state?.phase === "reward"){

            if(net.role === "guest")
                net.send("choice",{...stamp(),key:pick});
            else{

                choose(state,slot,pick);
                syncUi();
                broadcast();

            }
            return;

        }
        if(heir !== undefined){

            legacy.pick = Number(heir);
            storeLegacy(legacy);
            sendDiver();
            dock(false);
            return;

        }
        if(upgrade){

            if(buy(legacy,upgrade)){

                sound.play(v => v.tone({type:"triangle",freq:620,to:930,time:.14,gain:.2}),{key:"az-buy",gap:.05});
                sendDiver();

            }
            dock(false);
            return;

        }
        if(lift !== undefined){

            wing = Number(lift);
            dock(false);
            return;

        }
        switch(target.dataset.action){

            case "solo": dock(); break;
            case "dive": start(); break;
            case "dock":
                state = null;
                field.style.filter = "";
                $(".az-touch").hidden = pauseButton.hidden = true;
                dock();
                sendDiver();
                break;
            case "coop": coop(); break;
            case "title": title(); break;
            case "journal": page = 0; journal(); break;
            case "next": page = (page+1) % JOURNAL.length; journal(); break;
            case "prev": page = (page+JOURNAL.length-1) % JOURNAL.length; journal(); break;
            case "host": connect(true); break;
            case "pause": togglePause(); break;
            case "abandon": abandon(); break;
            case "sound":
                audible = !audible;
                sound.setVolume("master",audible ? .42 : 0);
                target.textContent = audible ? "Sound on" : "Sound off";
                target.setAttribute("aria-pressed",String(audible));
                if(screen === "play") field.focus({preventScroll:true});
                break;

        }

    });
    root.addEventListener("submit", event => {

        event.preventDefault();
        connect(false,event.target.querySelector("input").value.toUpperCase());

    });
    function press(id, action){

        if(!held.has(id))
            taps.add(action);
        held.set(id,action);

    }
    root.addEventListener("keydown", event => {

        if(!state || event.target.matches("input"))
            return;
        if((event.code === "Escape" || event.code === "KeyP" || event.code === "KeyM") && state.phase === "play"){

            event.preventDefault();
            if(!event.repeat) togglePause();
            return;

        }
        if(screen !== "play" || !KEYS[event.code])
            return;
        event.preventDefault();
        press(event.code,KEYS[event.code]);

    });
    window.addEventListener("keyup", event => held.delete(event.code));
    root.addEventListener("pointerdown", event => {

        const control = event.target.closest("[data-key]");
        if(!control)
            return;
        event.preventDefault();
        control.setPointerCapture(event.pointerId);
        press(event.pointerId,control.dataset.key);

    });
    root.addEventListener("lostpointercapture", event => held.delete(event.pointerId));
    root.addEventListener("focusout", event => {

        if(!root.contains(event.relatedTarget))
            cleanInput();

    });
    function inactive(){

        cleanInput();
        if(state?.phase === "play" && !paused && !net.ready)
            setPaused(true);

    }
    container.addEventListener("gameclose", inactive);
    window.addEventListener("blur", inactive);
    document.addEventListener("visibilitychange", () => {

        if(!document.hidden)
            return;
        inactive();
        // A background host loses its animation clock. Pause both screens together.
        if(net.ready && net.role === "host" && state?.phase === "play" && !paused)
            setPaused(true);

    });
    new IntersectionObserver(entries => {

        visible = entries[0].isIntersecting;
        if(!visible) inactive();

    }).observe($(".anez-content"));
    window.addEventListener("pagehide",() => net.stop());

    function readInput(){

        const down = new Set(held.values());
        const input = {axis:Number(down.has("right"))-Number(down.has("left")), down:down.has("drop"), jumpHeld:down.has("jump"),
            attack:down.has("attack"), use:taps.has("use"), strike:taps.has("attack"), jump:taps.has("jump"), drop:taps.has("drop"),
            dash:taps.has("dash"), tool:taps.has("tool")};
        taps.clear();
        return input;

    }

    function schedule(){

        if(!frameId)
            frameId = requestAnimationFrame(frame);

    }

    function frame(now){

        frameId = 0;
        if(!state)
            return;
        const dt = Math.min(.10,Math.max(0,(now-previousTime)/1000));
        previousTime = now;
        accumulator += dt;
        wireTime += dt;
        const guest = net.role === "guest";
        if(guest){

            if(screen === "play" && (wireTime >= .05 || taps.size)){

                net.send("input",{...stamp(),...readInput()});
                wireTime = 0;

            }
            accumulator = 0;

        }
        else{

            while(accumulator >= STEP){

                accumulator -= STEP;
                if(paused || state.phase !== "play")
                    continue;
                const local = readInput();
                if(now-remoteAt > 350)
                    remote = {};
                const before = state.arrival, phase = state.phase;
                step(state,[local,remote]);
                for(const tap of TAPS)
                    remote[tap] = false;
                const events = state.events.splice(0);
                view.effects(events);
                if(net.ready && outbox.length < 160)
                    outbox.push(...events);
                if(state.phase === "lost" || state.phase === "won")
                    keep();
                if(state.arrival !== before || state.phase !== phase){

                    remote = {};
                    broadcast();
                    wireTime = 0;

                }

            }
            syncUi();
            if(wireTime >= (state.phase === "play" && !paused ? .05 : .8)){

                broadcast();
                wireTime = 0;

            }

        }
        if(visible && (screen === "play" || !field.dataset.painted))
            view.draw(state,slot,dt,guest);
        if(visible)
            field.dataset.painted = "true";
        schedule();

    }

    if(new URLSearchParams(location.search).has("dev"))
        window.anez = {get state(){ return state; }, get role(){ return net.role; }, legacy, start, dock};

}
