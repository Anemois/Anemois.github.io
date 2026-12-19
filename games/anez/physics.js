// Bodies move through a room's grid of 36 px cells. Rock blocks from every side,
// a ledge only from above (a body can jump up through it or drop down through it),
// and spikes hurt whatever stands in them.
export const CELL = 36;
export const AIR = 0, ROCK = 1, LEDGE = 2, SPIKE = 3;
export const MAX_FALL = 900;


export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export const center = body => body.x + body.w/2;
export const middle = body => body.y + body.h/2;
export const overlaps = (a, b) => a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;


export function cell(geo, col, row){

    if(row < 0)
        return ROCK;
    if(row >= geo.rows)
        return AIR;
    // Past a side wall is rock, except in front of an open doorway.
    if(col < 0)
        return geo.open.west.includes(row) ? AIR : ROCK;
    if(col >= geo.cols)
        return geo.open.east.includes(row) ? AIR : ROCK;
    return geo.grid[row*geo.cols+col];

}


export const rockAt = (geo, x, y) => cell(geo, Math.floor(x/CELL), Math.floor(y/CELL)) === ROCK;


// Something to stand on: rock, or a ledge unless the body is dropping through.
function floorAt(geo, col, row, dropping){

    const kind = cell(geo, col, row);
    return kind === ROCK || kind === LEDGE && !dropping;

}


// Move a body by its velocity, stopping it at rock and landing it on floors.
// Sets wall (-1, 0, 1), grounded and bumped (hit its head).
export function moveBody(geo, b, dt, dropping = false){

    b.wall = 0;
    let x = b.x+b.vx*dt;
    const top = Math.floor(b.y/CELL), bottom = Math.floor((b.y+b.h-.01)/CELL);
    if(b.vx > 0){

        const col = Math.floor((x+b.w-.01)/CELL);
        for(let row = top; row <= bottom; row++){

            if(cell(geo,col,row) === ROCK){

                x = col*CELL-b.w;
                b.wall = 1;
                break;

            }

        }

    }
    else if(b.vx < 0){

        const col = Math.floor(x/CELL);
        for(let row = top; row <= bottom; row++){

            if(cell(geo,col,row) === ROCK){

                x = (col+1)*CELL;
                b.wall = -1;
                break;

            }

        }

    }
    b.x = x;

    const before = b.y+b.h;
    let y = b.y+b.vy*dt;
    const left = Math.floor(b.x/CELL), right = Math.floor((b.x+b.w-.01)/CELL);
    b.grounded = b.bumped = false;
    if(b.vy >= 0){

        // A fall never crosses more than one row in a step (MAX_FALL / 60 < CELL).
        const row = Math.floor((y+b.h)/CELL);
        const surface = row*CELL;
        if(before <= surface+.5){

            for(let col = left; col <= right; col++){

                if(floorAt(geo,col,row,dropping)){

                    y = surface-b.h;
                    b.vy = 0;
                    b.grounded = true;
                    break;

                }

            }

        }

    }
    else{

        const row = Math.floor(y/CELL);
        for(let col = left; col <= right; col++){

            if(cell(geo,col,row) === ROCK){

                y = (row+1)*CELL;
                b.vy = 0;
                b.bumped = true;
                break;

            }

        }

    }
    b.y = y;

}


// The surface a body stands on: "rock", "ledge" or null.
export function footing(geo, b){

    const row = Math.floor((b.y+b.h+1)/CELL);
    if(Math.abs(row*CELL-(b.y+b.h)) > 1)
        return null;
    let found = null;
    for(let col = Math.floor(b.x/CELL); col <= Math.floor((b.x+b.w-.01)/CELL); col++){

        const kind = cell(geo,col,row);
        if(kind === ROCK)
            return "rock";
        if(kind === LEDGE)
            found = "ledge";

    }
    return found;

}


// A walker looks one step ahead: is there a wall, or no floor to step onto?
export function blocked(geo, b, dir){

    const x = dir > 0 ? b.x+b.w+4 : b.x-4;
    const col = Math.floor(x/CELL);
    const feet = Math.floor((b.y+b.h-.01)/CELL);
    const head = Math.floor(b.y/CELL);
    for(let row = head; row <= feet; row++)
        if(cell(geo,col,row) === ROCK) return true;
    const below = cell(geo,col,feet+1);
    return below !== ROCK && below !== LEDGE;

}


// Spikes only hurt in the lower part of their cell, so grazing a tip is safe.
export function inSpikes(geo, b){

    const left = Math.floor(b.x/CELL), right = Math.floor((b.x+b.w-.01)/CELL);
    const top = Math.floor(b.y/CELL), bottom = Math.floor((b.y+b.h-.01)/CELL);
    for(let row = top; row <= bottom; row++){

        for(let col = left; col <= right; col++){

            if(cell(geo,col,row) === SPIKE && b.y+b.h > row*CELL+CELL*.42)
                return true;

        }

    }
    return false;

}


// A straight line through the room, checked every half cell.
export function clearLine(geo, x1, y1, x2, y2){

    const steps = Math.ceil(Math.hypot(x2-x1,y2-y1)/(CELL/2));
    for(let i = 1; i < steps; i++){

        const t = i/steps;
        if(rockAt(geo,x1+(x2-x1)*t,y1+(y2-y1)*t))
            return false;

    }
    return true;

}
