import {SYMBOL} from "./labyrinth.js";

const ink = "#392c49", chalk = "#fff0c9", signal = "#ff9364";


// The map shows where a seen passage goes. Rooms beyond that frontier are still unknown.
export function drawAtlas(ctx,s,x,y,w,h,mini = false){

    const seen = new Set(s.visited);
    const known = new Set(seen);
    for(const id of seen)
        for(const to of Object.values(s.nodes[id].links)) known.add(to);
    const nodes = s.nodes.filter(n => known.has(n.id));
    const xs = nodes.map(n => n.x), ys = nodes.map(n => n.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const unit = Math.min((w-8)/(maxX-minX+1),(h-6)/(maxY-minY+1),mini ? 18 : 47);
    const point = n => [x+w/2+(n.x-(minX+maxX)/2)*unit, y+h/2+(n.y-(minY+maxY)/2)*unit];
    ctx.save();
    ctx.lineWidth = mini ? 1 : 2;
    ctx.strokeStyle = mini ? ink : "#bb9faa";
    for(const n of nodes){

        const [ax,ay] = point(n);
        for(const to of Object.values(n.links)){

            if(to < n.id || !known.has(to) || (!seen.has(n.id) && !seen.has(to)))
                continue;
            const [bx,by] = point(s.nodes[to]);
            ctx.beginPath();
            ctx.moveTo(ax,ay);
            ctx.lineTo(bx,by);
            ctx.stroke();

        }

    }
    const rw = unit*.66, rh = unit*.51;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = 'bold ' + Math.max(9,Math.round(unit*.43)) + 'px monospace';
    for(const n of nodes){

        const [cx,cy] = point(n);
        const current = n.id === s.room;
        ctx.fillStyle = current ? signal : seen.has(n.id) ? chalk : ink;
        ctx.strokeStyle = mini ? ink : current ? signal : chalk;
        ctx.setLineDash(!seen.has(n.id) && !mini ? [3,2] : []);
        ctx.fillRect(cx-rw/2,cy-rh/2,rw,rh);
        ctx.strokeRect(cx-rw/2,cy-rh/2,rw,rh);
        if(!mini){

            ctx.fillStyle = seen.has(n.id) ? ink : chalk;
            const done = s.used.includes(n.id) || n.kind === "passage" && s.cleared.includes(n.id);
            ctx.fillText(done ? "✓" : SYMBOL[n.kind],cx,cy+1);

        }

    }
    ctx.restore();

}
