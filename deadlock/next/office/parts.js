// Small helpers every station uses to make grey parts, and bake() to merge a station's still parts.

import * as THREE from "../../../lib/three.js";

// one material per look, shared by every part that asks for it, so bake() can merge their meshes
const greys = new Map();


// a plain grey material; v is the grey level from 0 to 1
export function grey(v, {rough = 0.85, metal = 0, map = null, emissive = 0} = {}) {

    const key = [v, rough, metal, map?.uuid, emissive].join();
    if(greys.has(key))
        return greys.get(key);
    const m = new THREE.MeshStandardMaterial({color: new THREE.Color(v, v, v), roughness: rough, metalness: metal, map});
    if(emissive)
        m.emissive = new THREE.Color(emissive, emissive, emissive);
    greys.set(key, m);
    return m;

}


// a mesh that casts and takes shadows, placed in one call
export function part(geo, mat, x = 0, y = 0, z = 0, {cast = true, take = true} = {}) {

    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = take;
    return m;

}


// Merges every plain mesh under `root` into one mesh per material (and shadow setting), so a
// station costs a few draw calls instead of one per part. Subtrees in `keep` (things that move
// later, like a drawer) are left alone; instanced and multi-material meshes are kept too.
export function bake(root, keep = []) {

    root.updateMatrixWorld(true);
    const inverse = root.matrixWorld.clone().invert();
    const groups = new Map();
    const done = [];
    const walk = (obj) => {

        if(keep.includes(obj))
            return;
        for(const child of [...obj.children])
            walk(child);
        if(!obj.isMesh || obj.isInstancedMesh || Array.isArray(obj.material))
            return;
        let geo = obj.geometry.clone().applyMatrix4(inverse.clone().multiply(obj.matrixWorld));
        if(geo.index)
            geo = geo.toNonIndexed();
        const key = `${obj.material.uuid}|${obj.castShadow}|${obj.receiveShadow}`;
        if(!groups.has(key))
            groups.set(key, {mesh: obj, geos: []});
        groups.get(key).geos.push(geo);
        done.push(obj);

    };
    walk(root);
    for(const obj of done)
        obj.removeFromParent();
    for(const {mesh, geos} of groups.values()) {

        const merged = new THREE.BufferGeometry();
        for(const name of ["position", "normal", "uv"]) {

            const size = name === "uv" ? 2 : 3;
            const data = new Float32Array(geos.reduce((n, g) => n + g.attributes.position.count * size, 0));
            let at = 0;
            for(const g of geos) {

                const a = g.attributes[name];
                for(let i = 0; i < g.attributes.position.count; i++)
                    for(let k = 0; k < size; k++)
                        data[at++] = a ? a.array[i * a.itemSize + k] : 0;

            }
            merged.setAttribute(name, new THREE.BufferAttribute(data, size));

        }
        merged.computeBoundingSphere();
        root.add(part(merged, mesh.material, 0, 0, 0, {cast: mesh.castShadow, take: mesh.receiveShadow}));

    }
    return root;

}
