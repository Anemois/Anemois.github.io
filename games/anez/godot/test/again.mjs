// The run that goes on, in a real page: a dawn is saved, the page is loaded again and GO ON is pressed; a sign at the
// fork is clicked; the link at the end is copied and opened as a friend would. Look at the pictures: only the link
// and script errors are checked here.
//
//   node games/anez/godot/test/again.mjs [folder for the pictures]

import {launch, openGame, perform} from "../../../../dev/godot/play.mjs";

const out = process.argv[2] ?? "/tmp/godot-shots";
const site = await launch();
const home = `${site.url}/games/anez/web/index.html`;
const page = await openGame(site, "anez", {size: [800, 450], query: "dev=night2&stop=2&start=boarded&save&bot&calm&at=88&luck=4242"});

await page.context().grantPermissions(["clipboard-read", "clipboard-write"], {origin: site.url});
await perform([page], "wait 12; shot again-dawn", out);

await page.goto(home);
await perform([page], "wait 11; shot again-title; click 156 317; wait 3; shot again-gone-on", out);

await page.goto(`${home}?dev=roads&luck=4242`);
await perform([page], "wait 9; shot again-fork; click 600 200; wait 3; shot again-arrived", out);

await page.goto(`${home}?dev=lost&stop=2&back=1&luck=4242`);
await perform([page], "wait 10; press l; wait 0.5; shot again-lost", out);

const link = await page.evaluate(() => navigator.clipboard.readText());

if(link !== `${home}?luck=4242&beat=2.1.1`)
    page.problems.push(`the link is wrong: ${link}`);

await page.goto(link);
await perform([page], "wait 11; shot again-friend", out);
await site.close();
console.log(page.problems.length ? page.problems.join("\n") : "again: no errors");
process.exit(page.problems.length ? 1 : 0);
