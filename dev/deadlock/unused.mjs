// The rules of a style sheet that a page can never use: those that need a class none of its scripts ever writes. For pack.mjs: index.html
// shares its style with office.html, and a third of it is for objects that are drawn otherwise there.
// A class counts as written if its name stands anywhere in the scripts as a word of its own, or if they put a name together that begins like it (`tone-${x}`).

const NAME = /\.(-?[a-zA-Z_][\w-]*)/g;


// {css, left}: the style without them, and the selectors that went. `css`: as esbuild writes it (minified, no comments); `text`: all scripts of the page
export function unused(css, text) {

    const words = new Set(text.match(/-?[a-zA-Z_][\w-]*/g)), begun = [...new Set([...text.matchAll(/([a-zA-Z][\w-]*-)(?:\$\{|["'`]\s*\+)/g)].map((m) => m[1]))], left = [];
    const written = (name) => words.has(name) || begun.some((x) => name.startsWith(x));
    // (`:not(.x)` asks for nothing)
    const holds = (selector) => [...selector.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, "").replace(/\[[^\]]*\]/g, "").matchAll(NAME)].every((m) => written(m[1])) || (left.push(selector), false);
    // a, b(c, d) -> ["a", "b(c, d)"]
    const split = (list) => {

        const out = [""];
        let deep = 0;
        for(const c of list) {

            deep += "([".includes(c) ? 1 : ")]".includes(c) ? -1 : 0;
            c === "," && !deep ? out.push("") : (out[out.length - 1] += c);

        }
        return out;

    };

    function rules(s) {

        let out = "", i = 0;
        while(i < s.length) {

            const open = s.indexOf("{", i), end = s.indexOf(";", i);
            // @import ...; and the like
            if(end >= 0 && (open < 0 || end < open)) {

                out += s.slice(i, end + 1);
                i = end + 1;
                continue;

            }
            if(open < 0)
                return out + s.slice(i);
            let deep = 1, k = open + 1, quote = "";
            for(; deep; k++) {

                const c = s[k];
                if(quote)
                    quote = c === quote ? "" : quote;
                else if(c === '"' || c === "'")
                    quote = c;
                else
                    deep += c === "{" ? 1 : c === "}" ? -1 : 0;

            }
            const name = s.slice(i, open), body = s.slice(open + 1, k - 1);
            i = k;
            if(/^@(media|supports|container|layer)/.test(name.trim())) {

                const inner = rules(body);
                if(inner)
                    out += `${name}{${inner}}`;

            }
            else if(name.trim().startsWith("@"))
                out += `${name}{${body}}`;
            else {

                // (:is(.a, .b) is used if one of them is: looked at as a whole it would need both, so it is taken apart first)
                const kept = split(name).filter((x) => /:(is|where|has)\(/.test(x) || holds(x));
                if(kept.length)
                    out += `${kept.join(",")}{${body}}`;

            }

        }
        return out;

    }
    return {css: rules(css), left};

}
