// The heroes' real pictures for the browser tests, asked for once a machine and kept in the temp folder (ART=). The fake API's heroes
// borrow one each. Behind a proxy: NODE_USE_ENV_PROXY=1. A drawn stand-in once hid that the page looked bad: so there are none.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const folder = process.env.ART || path.join(os.tmpdir(), "deadlock-art");
const AGENT = {headers: {"user-agent": "Mozilla/5.0 (deadlock tests)"}};


async function kept(name, url) {

    const file = path.join(folder, name);
    if(!fs.existsSync(file)) {

        const r = await fetch(url, AGENT);
        if(!r.ok)
            throw new Error(`${url}: ${r.status}`);
        fs.mkdirSync(folder, {recursive: true});
        fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));

    }
    return fs.readFileSync(file);

}


// answers the tab's requests for heroes' pictures; `asked`: their addresses
export async function realArt(tab, asked) {

    const all = JSON.parse(await kept("heroes.json", "https://api.deadlock-api.com/v1/assets/heroes?only_active=true")).map((h) => h.images.icon_hero_card_webp).filter(Boolean);
    await tab.route(/deadlock-api\.com\/.*\.(webp|png|svg)/, async (route) => {

        const url = route.request().url(), fake = /\/h(\d+)(_card|_sm|_mm)/.exec(url), real = fake ? all[fake[1] % all.length].replace("_card", fake[2]) : url;
        asked.push(url);
        // (as its own server says, so that the page may read it)
        await kept(path.basename(new URL(real).pathname), real).then((body) => route.fulfill({contentType: "image/webp", headers: {"access-control-allow-origin": "*"}, body}), () => route.abort());

    });

}
