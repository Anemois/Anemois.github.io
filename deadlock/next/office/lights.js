// The office's lights. Only the street light casts shadows.

import * as THREE from "../../../lib/three.js";
import { blindsMask } from "./textures.js";
import { BACK } from "./shell.js";


// the lights: the street light through the blinds (the one shadow caster), the desk lamp, and a
// faint fill so the shadows are deep but not empty
export function buildLights(scene, desk, cabinet) {

    const street = new THREE.SpotLight(0xffffff, 170, 0, 0.17, 0.3, 1.5);
    street.position.set(-8.2, 3.9, 0.9);
    street.target.position.set(0, 1.55, BACK);
    street.map = blindsMask();
    street.castShadow = true;
    street.shadow.mapSize.set(2048, 2048);
    street.shadow.bias = -0.0004;
    street.shadow.camera.near = 2;
    street.shadow.camera.far = 14;
    scene.add(street, street.target);

    // the lamp's bulb sits under its shade; its pool is a downward spot without shadows
    const bulb = desk.userData.bulb;
    // (softer than before: the blotter's far side burnt out white)
    const lamp = new THREE.SpotLight(0xffffff, 11, 0.95, 0.95, 0.7, 1);
    lamp.position.copy(bulb);
    lamp.target.position.copy(desk.userData.pool);
    scene.add(lamp, lamp.target);
    const glow = new THREE.PointLight(0xffffff, 0.6, 2.2, 2);
    glow.position.copy(bulb).add(new THREE.Vector3(0, -0.05, 0.1));
    scene.add(glow);

    // the picture light over the board, so the board is what you look at first
    const pic = new THREE.SpotLight(0xffffff, 12, 3, 0.95, 0.7, 1.2);
    pic.position.set(0, 2.92, BACK + 0.5);
    pic.target.position.set(0, 1.55, BACK);
    scene.add(pic, pic.target);

    // a narrow lamp from the ceiling onto the cabinet's top drawers, so their label cards read and
    // an open drawer shows inside; it casts no shadow (the street light is the only one that does)
    const cab = new THREE.SpotLight(0xffffff, 7, 4.5, 0.32, 0.65, 1.3);
    cab.position.copy(cabinet.localToWorld(new THREE.Vector3(-0.45, 2.75, 1.5)));
    cab.target.position.copy(cabinet.localToWorld(new THREE.Vector3(0, 1.12, 0.45)));
    scene.add(cab, cab.target);

    scene.add(new THREE.HemisphereLight(0x9a9a9a, 0x101010, 0.35));
    // a low fill from behind the viewer, so the near floor and desk front read
    const fill = new THREE.PointLight(0xffffff, 9, 12, 2);
    fill.position.set(1.5, 2.6, 4.5);
    scene.add(fill);
    return {fill, street};

}
