import {ORBITS} from "./orbits.js";
import {BLUEPRINTS, RELICS, alloyRate, duration, commission, fillCommission, research, researchCost, sector, sectorAt, surveyRate} from "./expedition.js";
import {nextHunt, huntPhase} from "./guardians.js";
import {format, setText} from "./util.js";


export function stationPanel(root, getSave, toggleHunt, commit){

    const $ = selector => root.querySelector(selector);
    const orders = [...root.querySelectorAll("[data-order]")];
    const station = () => getSave().station;

    for(const button of orders)
        button.onclick = () => {

            station().order = button.dataset.order;
            commit();

        };

    $(".af-engage").onclick = toggleHunt;
    $(".af-deliver").onclick = () => {

        const save = getSave();
        const orbit = ORBITS.find(item => item.id === save.active);

        if(fillCommission(save, orbit))
            commit();

    };


    function row(parent, label, action){

        const button = document.createElement("button");
        const title = document.createElement("span");
        const detail = document.createElement("small");
        button.className = "af-plan";
        title.textContent = label;
        button.append(title, detail);
        $(parent).append(button);
        button.onclick = action;
        return {button, title, detail};

    }


    const plans = BLUEPRINTS.map(plan => row(".af-plans", plan.name, () => {

        if(research(station(), plan))
            commit();

    }));

    const gear = RELICS.map(relic => row(".af-gear", relic.name, () => {

        if(station().cleared >= relic.kills){

            station().relic = relic.id;
            commit();

        }

    }));


    return function draw(hunt, orbit){

        const s = station();
        const index = sectorAt(s.travel);
        const here = sector(index);
        const next = sector(index + 1);
        const job = hunt ?? nextHunt(s);
        setText($(".af-log-sector"), "Sector " + (index + 1));
        setText($(".af-log-name"), here.name);
        $(".af-route").value = (s.travel - here.start) / (next.start - here.start);
        setText($(".af-arrival"), next.name + " in " + duration((next.start - s.travel) / surveyRate(s)));
        setText($(".af-salvage"), format(Math.floor(s.alloy)) + " alloy · " + format(alloyRate(s)) + "/h · " + (s.order === "survey" ? "full survey speed" : "60% survey speed"));
        setText($(".af-target"), job.name + " · " + job.sector);
        setText($(".af-intel"), job.hint + " Win " + job.bounty + " alloy" + (job.patrol ? "." : " and +8% fleet yield."));
        setText($(".af-engage"), hunt ? "Withdraw" : (job.patrol ? "Patrol with " : "Hunt with ") + orbit.name);
        setText($(".af-contract small"), job.patrol ? "Deep-space patrol" : "Guardian bounty");
        orders[0].title = "Full survey speed";
        orders[1].title = "2.5× alloy at 60% survey speed";

        for(const button of orders)
            button.setAttribute("aria-pressed", String(button.dataset.order === s.order));

        const cargo = commission(s, orbit);
        const tickets = Math.floor(s.tickets);
        setText($(".af-commission"), tickets ? tickets + " available · Link two orbs on " + s.chains + "/" + cargo.chains + " dashes or deliver cargo for " + cargo.reward + " alloy."
            : "Next commission in " + duration((1 - s.tickets) * 10800) + ".");
        setText($(".af-deliver"), "Deliver " + format(cargo.price) + " " + orbit.id);
        $(".af-deliver").disabled = tickets < 1 || getSave().fields[orbit.id].balance < cargo.price;

        const firstLocked = BLUEPRINTS.find(plan => plan.sector > index);

        for(const [i, plan] of BLUEPRINTS.entries()){

            const {button, title, detail} = plans[i];
            const price = researchCost(s, plan);
            button.hidden = plan.sector > index && plan !== firstLocked;
            button.disabled = !!hunt || plan.sector > index || s.alloy < price;
            setText(title, plan.name + " " + s[plan.id] + " · " + format(price) + " alloy");
            setText(detail, plan.sector > index ? "Blueprint at " + sector(plan.sector).name : plan.effect);

        }

        $(".af-relics").hidden = s.cleared < 1;

        for(const [i, relic] of RELICS.entries()){

            const {button, detail} = gear[i];
            button.disabled = !!hunt || relic.kills > s.cleared;
            button.setAttribute("aria-pressed", String(s.relic === relic.id));
            setText(detail, button.disabled && relic.kills > s.cleared ? "Defeat " + relic.kills + " guardians" : relic.effect);

        }

        if(hunt)
            setText($(".af-intel"), huntPhase(hunt) + " · " + hunt.hint);

    };

}
