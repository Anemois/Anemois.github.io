// Small helpers every station uses to make grey parts.

import * as THREE from "../../../lib/three.js";


// a plain grey material; v is the grey level from 0 to 1
export function grey(v, {rough = 0.85, metal = 0, map = null, emissive = 0} = {}) {

    const m = new THREE.MeshStandardMaterial({color: new THREE.Color(v, v, v), roughness: rough, metalness: metal, map});
    if(emissive)
        m.emissive = new THREE.Color(emissive, emissive, emissive);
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
