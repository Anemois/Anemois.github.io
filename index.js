const GAMES = [

    {
        name:"click_speed",
        column:0,
        order:0
    },


    {
        name:"reaction_time",
        column:0,
        order:1
    },


    {
        name:"tetris",
        column:1,
        order:0
    },


    {
        name:"anetan",
        column:1,
        order:1
    },


    {
        name:"anefk",
        full:true,
        order:0
    },


    {
        name:"anetd",
        full:true,
        order:1
    },


    {
        name:"anecrawler",
        full:true,
        order:2
    },


    {
        name:"anez",
        title:"AneZ",
        full:true,
        order:3
    },


    {
        name:"brainstorm-card",
        title:"午後激盪",
        full:true,
        order:4
    },


    {
        name:"anetower",
        title:"AneTower",
        full:true,
        order:5
    }

];


const GAME_ROOT =
    new URL(
        "./games/",
        import.meta.url
    );


// Hover previews a game. A click pins it until the player leaves or switches cards.
let hovered = null;
let focused = null;
let open = null;

// How long a card's body takes to slide open or shut (the transitions in index.css and the games' css).
const SLIDE_MS = 300;


document.addEventListener(
    "DOMContentLoaded",
    init
);


async function init(){

    const games =
        document.querySelector(
            "#games"
        );


    const wrapper =
        document.querySelector(
            "#games-wrapper"
        );


    const columns =
        document.querySelectorAll(
            "#games .game-column"
        );


    const fullContainer =
        document.querySelector(
            "#games-full"
        );


    await Promise.all(
        GAMES.map(game => loadGame(game, columns, fullContainer))
    );

    games.classList.remove("loading");
    wrapper.classList.add("ready");

    document.addEventListener("pointerdown", onPointerDown, true);

    for(const type of ["fullscreenchange", "webkitfullscreenchange"])
        document.addEventListener(type, updateFullscreenButtons);

}


async function loadGame(
    game,
    columns,
    fullContainer
){

    const {
        name,
        column,
        full
    } = game;


    let targetColumn;


    if(full){

        targetColumn =
            fullContainer;

    }

    else{

        targetColumn =
            columns[column];

    }


    if(!targetColumn){

        throw new Error(
            `Game "${name}" has invalid placement.`
        );

    }


    const gameContainer =
        document.createElement(
            "div"
        );


    gameContainer.className =
        full ? "game-slot full" : "game-slot";
    gameContainer.dataset.game = name;


    targetColumn.appendChild(
        gameContainer
    );


    try{

        await mountGame(name, gameContainer);
        addCardControls(gameContainer, game.title);
        addFullscreenButton(gameContainer);

    }
    catch(error){

        console.error(`Failed to load ${name}:`, error);

        const message = document.createElement("p");
        message.className = "game-load-error";
        message.textContent = `${game.title ?? name} could not load.`;
        gameContainer.replaceChildren(message);

    }

}


async function mountGame(name, gameContainer){

    const gameRoot =
        new URL(
            `${name}/`,
            GAME_ROOT
        );


    const htmlURL =
        new URL(
            `${name}.html`,
            gameRoot
        );


    const cssURL =
        new URL(
            `${name}.css`,
            gameRoot
        );


    const jsURL =
        new URL(
            `${name}.js`,
            gameRoot
        );


    const [
        html,
        ,
        gameModule
    ] =
        await Promise.all([

            loadHTML(
                htmlURL
            ),

            loadCSS(
                cssURL
            ),

            import(
                jsURL.href
            )

        ]);


    gameContainer.innerHTML =
        html;


    if(
        typeof gameModule.init !==
        "function"
    ){

        throw new Error(
            `Game "${name}" does not export init().`
        );

    }


    await gameModule.init(
        gameContainer
    );

}


async function loadHTML(url){

    const response =
        await fetch(url);


    if(!response.ok){

        throw new Error(
            `Could not load HTML: ${url.href}`
        );

    }


    return response.text();

}


function loadCSS(url){

    return new Promise(
        (resolve,reject)=>{

            const link =
                document.createElement(
                    "link"
                );


            link.rel =
                "stylesheet";


            link.href =
                url.href;


            link.onload =
                resolve;


            link.onerror =
                ()=>{

                    reject(
                        new Error(
                            `Could not load CSS: ${url.href}`
                        )
                    );

                };


            document.head.appendChild(
                link
            );

        }
    );

}


/* ---------------- Cards ---------------- */

function addCardControls(slot, title){

    const card = slot.firstElementChild;
    const header = card.firstElementChild;
    const content = card.querySelector(':scope > [class$="-content"]');
    const name = title ?? header.querySelector("h2").textContent.trim();

    slot.classList.add("game-card");
    content.inert = true;
    content.id ||= slot.dataset.game + "-panel";
    if(slot.classList.contains("full"))
        content.style.maxHeight = "0px";

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "game-toggle";
    toggle.textContent = "+";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", content.id);
    toggle.setAttribute("aria-label", `Toggle ${name} card`);
    slot.appendChild(toggle);

    slot.addEventListener("pointerenter", event => {

        if(event.pointerType !== "touch"){

            hovered = slot;
            updateOpen();

        }

    });
    slot.addEventListener("pointerleave", () => {

        if(hovered === slot){

            hovered = null;
            updateOpen();

        }

    });
    toggle.addEventListener("keydown", event => event.stopPropagation());
    toggle.addEventListener("click", () => {

        if(focused === slot){

            hovered = null;
            setFocus(null);

        }
        else
            setFocus(slot);

    });

    // A header that changes while the card floats (a new score wraps it)
    // changes the closed card's height too.
    new ResizeObserver(() => {

        const held = parseFloat(slot.style.getPropertyValue("--card-height"));
        if(!held || fullscreenElement() === slot)
            return;

        const height = header.getBoundingClientRect().height;
        slot.style.setProperty("--card-height", `${held+height-slot.headerHeight}px`);
        slot.headerHeight = height;

    }).observe(header);

}


// Keep the closed card's height in the page while the open card floats above it.
function holdPlace(slot){

    slot.headerHeight = slot.firstElementChild.firstElementChild.getBoundingClientRect().height;
    slot.style.setProperty("--card-height", `${slot.getBoundingClientRect().height}px`);

}


function onPointerDown(event){

    if(event.button !== 0 || event.target.closest(".game-toggle,.fullscreen-button"))
        return;

    const slot = event.target.closest(".game-card");
    if(!slot)
        hovered = null;

    setFocus(slot);

}


function setFocus(slot){

    if(slot !== focused){

        if(focused){

            focused.classList.remove("focused");
            focused.querySelector(".game-toggle").textContent = "+";

        }
        focused = slot;
        if(focused){

            focused.classList.add("focused");
            focused.querySelector(".game-toggle").textContent = "−";

        }

    }
    updateOpen();

}


function updateOpen(){

    const next = fullscreenElement()?.closest(".game-card") ?? focused ?? hovered;
    if(next === open)
        return;

    if(open)
        showCard(open, false);

    open = next;
    if(open)
        showCard(open, true);

}


function showCard(slot, expanded){

    const card = slot.firstElementChild;
    const content = card.querySelector(':scope > [class$="-content"]');
    const toggle = slot.querySelector(".game-toggle");

    // A card still sliding shut is still floating in its held place.
    clearTimeout(slot.settling);
    if(expanded && !slot.classList.contains("is-landing"))
        holdPlace(slot);

    slot.classList.toggle("is-open", expanded);
    slot.classList.toggle("is-landing", !expanded);
    toggle.setAttribute("aria-expanded", String(expanded));
    content.inert = !expanded;
    if(slot.classList.contains("full"))
        slide(content, expanded);

    slot.settling = setTimeout(() => settle(slot, content, expanded), SLIDE_MS);
    slot.dispatchEvent(new Event(expanded ? "gameopen" : "gameclose"));

}


// Slide a full-width card's body from where it is now to its whole height, or shut.
function slide(content, expanded){

    content.style.maxHeight = `${content.getBoundingClientRect().height}px`;
    content.offsetHeight;
    content.style.maxHeight = expanded ? `${content.scrollHeight}px` : "0px";

}


// After the slide an open body may grow with its game, and a shut card rejoins the page.
function settle(slot, content, expanded){

    if(expanded){

        if(slot.classList.contains("full"))
            content.style.maxHeight = "none";

        return;

    }
    slot.classList.remove("is-landing");
    slot.style.removeProperty("--card-height");

}


/* ---------------- Full screen ---------------- */
// Every game gets a small button in its top right corner that fills the
// screen with it. A game in full screen is also focused, so it stays open;
// Esc (or the button again) leaves full screen.


const EXPAND_ICON =
    `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/>
    </svg>`;

const SHRINK_ICON =
    `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M6 2v4H2M14 6h-4V2M10 14v-4h4M2 10h4v4"/>
    </svg>`;


const fullscreenElement = () =>
    document.fullscreenElement
    ?? document.webkitFullscreenElement
    ?? null;


function addFullscreenButton(slot){

    // iPhones only allow videos to go full screen
    if(
        !document.fullscreenEnabled
        && !document.webkitFullscreenEnabled
    ){

        return;

    }


    const button =
        document.createElement(
            "button"
        );


    button.type =
        "button";

    button.className =
        "fullscreen-button";


    // the button sits on the slot, beside the game: keep its clicks from
    // reaching games that listen on their slot (click speed would count them)
    for(const type of ["pointerdown", "mousedown", "click"]){

        button.addEventListener(
            type,
            event => event.stopPropagation()
        );

    }


    button.addEventListener("keydown", event => event.stopPropagation());

    button.addEventListener(
        "click",
        () => {

            // so Space and Enter go to the game, not back to this button
            button.blur();

            toggleFullscreen(
                slot
            );

        }
    );


    slot.appendChild(
        button
    );


    showFullscreenState(
        slot,
        button
    );

}


function toggleFullscreen(slot){

    if(fullscreenElement() === slot){

        (document.exitFullscreen ?? document.webkitExitFullscreen)
            ?.call(document);

        return;

    }


    setFocus(
        slot
    );


    const request =
        slot.requestFullscreen
        ?? slot.webkitRequestFullscreen;


    Promise.resolve(
        request?.call(slot)
    ).catch(
        () => {}
    );

}


function updateFullscreenButtons(){

    for(const button of document.querySelectorAll(".fullscreen-button")){

        showFullscreenState(
            button.parentElement,
            button
        );

    }


    const slot = fullscreenElement()?.closest(".game-card");


    if(slot)
        setFocus(slot);
    else
        updateOpen();

}


function showFullscreenState(slot, button){

    const on =
        fullscreenElement() === slot;


    button.innerHTML =
        on ? SHRINK_ICON : EXPAND_ICON;

    button.title =
        on ? "Exit full screen (Esc)" : "Full screen";

    button.setAttribute(
        "aria-label",
        button.title
    );

}
