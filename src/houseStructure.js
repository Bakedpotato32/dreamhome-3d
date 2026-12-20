import * as THREE from 'three';
import { MAT } from './materials.js';

export function buildHouseStructure(scene) {
  const houseRoot = new THREE.Group();
  const groundGroup = new THREE.Group();
  const firstGroup = new THREE.Group();
  const terraceGroup = new THREE.Group();
  const ledFixtures = [];
  const smartLights = [];
  const interactables = {};

  houseRoot.add(groundGroup, firstGroup, terraceGroup);
  scene.add(houseRoot);

  function box(w, h, l, x, y, z, mat, parent, cast = true, receive = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = receive;
    parent.add(m);
    return m;
  }

  function tagGroup(group, id) {
    group.traverse(child => {
      if (child.isMesh) child.userData.interactId = id;
    });
  }

  function addWindow(w, h, x, y, z, parent, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const f = 0.22;
    box(w, f, 0.55, 0, h / 2 - f / 2, 0, MAT.steelDark, g, false);
    box(w, f, 0.55, 0, -h / 2 + f / 2, 0, MAT.steelDark, g, false);
    box(f, h, 0.55, -w / 2 + f / 2, 0, 0, MAT.steelDark, g, false);
    box(f, h, 0.55, w / 2 - f / 2, 0, 0, MAT.steelDark, g, false);
    box(0.14, h - f * 2, 0.35, 0, 0, 0, MAT.steelDark, g, false);
    box(w - f * 2, h - f * 2, 0.08, 0, 0, 0, MAT.glass, g, false, false);
    box(w + 0.3, 0.16, 0.72, 0, -h / 2 - 0.05, 0.08, MAT.granite, g, false);
    parent.add(g);
  }

  function addLedStrip(w, x, y, z, parent) {
    const strip = box(w, 0.12, 0.2, x, y, z, MAT.ledWarm, parent, false, false);
    ledFixtures.push(strip);
  }

  // 2 Smart PointLights for 60 FPS mobile performance
  const frontGlow = new THREE.PointLight(0xffcf77, 22, 34, 1.5);
  frontGlow.position.set(0, 15.5, 22.0);
  firstGroup.add(frontGlow);
  smartLights.push({ light: frontGlow, baseIntensity: 22 });

  const interiorGlow = new THREE.PointLight(0xfff1d0, 18, 38, 1.4);
  interiorGlow.position.set(0, 14.0, -2.0);
  groundGroup.add(interiorGlow);
  smartLights.push({ light: interiorGlow, baseIntensity: 18 });

  // =========================================================================
  // 1. GROUND FLOOR
  // =========================================================================
  box(12.4, 0.7, 40.4, 0, 0.35, 0, MAT.wallCharcoal, groundGroup, false, true);
  box(11.8, 0.12, 32.8, 0, 0.72, -3.4, MAT.floorTile, groundGroup, false, true);
  box(11.8, 0.12, 7.2, 0, 0.72, 16.4, MAT.paver, groundGroup, false, true);

  const ramp = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.4, 2.2), MAT.paver);
  ramp.position.set(3.8, 0.3, 20.6); ramp.rotation.x = 0.22; ramp.receiveShadow = true;
  groundGroup.add(ramp);

  // Front Boundary Wall & Pillars
  box(7.8, 4.6, 0.55, -2.1, 3.0, 19.7, MAT.wallExt, groundGroup);
  box(7.9, 0.25, 0.72, -2.1, 5.35, 19.7, MAT.granite, groundGroup, false);
  for (let i = 0; i < 3; i++) box(6.4, 0.18, 0.12, -2.1, 3.4 + i * 0.55, 20.0, MAT.woodTeak, groundGroup, false);
  box(0.85, 5.8, 0.9, 1.8, 3.6, 19.7, MAT.wallCharcoal, groundGroup);
  box(0.85, 5.8, 0.9, 5.75, 3.6, 19.7, MAT.wallCharcoal, groundGroup);
  ledFixtures.push(box(0.45, 0.55, 0.45, 1.8, 6.75, 19.7, MAT.ledWarm, groundGroup, false, false));
  ledFixtures.push(box(0.45, 0.55, 0.45, 5.75, 6.75, 19.7, MAT.ledWarm, groundGroup, false, false));

  // INTERACTIVE: 4' Slatted Main Gate (hinged at X = 2.22, Z = 19.7)
  const gatePivot = new THREE.Group();
  gatePivot.position.set(2.22, 0.8, 19.7);
  box(3.15, 0.22, 0.18, 1.58, 4.3, 0, MAT.steelDark, gatePivot, false);
  box(3.15, 0.22, 0.18, 1.58, 0.2, 0, MAT.steelDark, gatePivot, false);
  box(0.18, 4.3, 0.18, 0.08, 2.25, 0, MAT.steelDark, gatePivot, false);
  box(0.18, 4.3, 0.18, 3.08, 2.25, 0, MAT.steelDark, gatePivot, false);
  for (let gx = 0.4; gx <= 2.8; gx += 0.4) box(0.14, 4.0, 0.1, gx, 2.25, 0, MAT.woodTeak, gatePivot, false);
  tagGroup(gatePivot, 'gate');
  groundGroup.add(gatePivot);
  interactables.gate = { type: 'swing', obj: gatePivot, open: false, closedRot: 0, openRot: -Math.PI * 0.55, label: 'Main Gate', pos: new THREE.Vector3(3.8, 2.5, 19.7) };

  // Outer Side & Rear Walls
  box(0.6, 10.0, 33.2, -5.7, 5.7, -3.4, MAT.wallExt, groundGroup);
  box(0.6, 10.0, 33.2, 5.7, 5.7, -3.4, MAT.wallExt, groundGroup);
  box(3.8, 10.0, 0.6, -4.1, 5.7, -19.7, MAT.wallExt, groundGroup);
  box(3.8, 10.0, 0.6, 4.1, 5.7, -19.7, MAT.wallExt, groundGroup);
  box(4.4, 3.2, 0.6, 0, 2.3, -19.7, MAT.wallExt, groundGroup);
  box(4.4, 2.3, 0.6, 0, 9.55, -19.7, MAT.wallExt, groundGroup);
  addWindow(4.4, 4.5, 0, 6.15, -19.7, groundGroup);

  // Front Hall Wall
  box(1.3, 10.0, 0.6, -5.05, 5.7, 13.0, MAT.wallExt, groundGroup);
  box(4.4, 3.2, 0.6, -2.2, 2.3, 13.0, MAT.wallExt, groundGroup);
  box(4.4, 2.3, 0.6, -2.2, 9.55, 13.0, MAT.wallExt, groundGroup);
  addWindow(4.4, 4.5, -2.2, 6.15, 13.0, groundGroup);
  box(1.2, 10.0, 0.6, 0.6, 5.7, 13.0, MAT.wallExt, groundGroup);
  box(3.4, 2.7, 0.6, 2.9, 9.35, 13.0, MAT.wallExt, groundGroup);
  box(1.4, 10.0, 0.6, 5.0, 5.7, 13.0, MAT.wallExt, groundGroup);

  // INTERACTIVE: Teak Main Entrance Door (hinged at X = 4.3, Z = 13.0)
  const mainDoorPivot = new THREE.Group();
  mainDoorPivot.position.set(4.3, 0.78, 13.0);
  box(3.1, 7.2, 0.28, -1.55, 3.6, 0, MAT.woodTeak, mainDoorPivot, false);
  box(0.15, 3.2, 0.36, -2.75, 3.6, 0.05, MAT.steelBrushed, mainDoorPivot, false);
  tagGroup(mainDoorPivot, 'mainDoor');
  groundGroup.add(mainDoorPivot);
  interactables.mainDoor = { type: 'swing', obj: mainDoorPivot, open: false, closedRot: 0, openRot: Math.PI * 0.52, label: 'Main Door', pos: new THREE.Vector3(2.9, 4.0, 13.0) };

  addLedStrip(1.8, -2.2, 10.25, 16.0, groundGroup);
  addLedStrip(1.8, 2.9, 10.25, 16.0, groundGroup);

  // Ground Interior Partitions
  box(3.8, 10.0, 0.38, -3.5, 5.7, 2.0, MAT.wallInt, groundGroup, false);
  box(3.2, 10.0, 0.38, 3.8, 5.7, 2.0, MAT.wallInt, groundGroup, false);
  box(4.0, 2.2, 0.38, 0.3, 9.6, 2.0, MAT.wallInt, groundGroup, false);
  box(4.0, 10.0, 0.38, -3.4, 5.7, 0.5, MAT.wallInt, groundGroup, false);
  box(4.0, 10.0, 0.38, -3.4, 5.7, -5.5, MAT.wallInt, groundGroup, false);
  box(0.38, 10.0, 3.2, -1.4, 5.7, -1.1, MAT.wallInt, groundGroup, false);
  box(0.38, 2.8, 2.8, -1.4, 9.3, -4.1, MAT.wallInt, groundGroup, false);
  box(3.0, 10.0, 0.38, 3.9, 5.7, -5.5, MAT.wallInt, groundGroup, false);
  box(0.38, 10.0, 3.0, 2.4, 5.7, -7.0, MAT.wallInt, groundGroup, false);
  box(4.6, 10.0, 0.38, -3.1, 5.7, -8.5, MAT.wallInt, groundGroup, false);
  box(3.2, 10.0, 0.38, 3.8, 5.7, -8.5, MAT.wallInt, groundGroup, false);
  box(3.2, 2.7, 0.38, 0.7, 9.35, -8.5, MAT.wallInt, groundGroup, false);

  // =========================================================================
  // 2. FIRST FLOOR + MODERN ELEVATION
  // =========================================================================
  box(12.2, 0.5, 11.4, 0, 10.85, -14.2, MAT.wallExt, firstGroup);
  box(8.1, 0.5, 21.0, -2.05, 10.85, 2.0, MAT.wallExt, firstGroup);
  box(3.8, 0.5, 7.5, 4.0, 10.85, -1.75, MAT.wallExt, firstGroup);
  box(12.2, 0.5, 8.6, 0, 10.85, 16.5, MAT.wallExt, firstGroup);

  box(11.6, 0.08, 11.0, 0, 11.12, -14.2, MAT.floorTile, firstGroup, false, true);
  box(7.8, 0.08, 20.6, -2.0, 11.12, 2.0, MAT.floorTile, firstGroup, false, true);
  box(11.6, 0.08, 8.2, 0, 11.12, 16.5, MAT.floorTile, firstGroup, false, true);

  box(0.6, 9.8, 36.6, -5.7, 16.0, -1.7, MAT.wallExt, firstGroup);
  box(0.6, 9.8, 36.6, 5.7, 16.0, -1.7, MAT.wallExt, firstGroup);
  box(3.8, 9.8, 0.6, -4.1, 16.0, -19.7, MAT.wallExt, firstGroup);
  box(3.8, 9.8, 0.6, 4.1, 16.0, -19.7, MAT.wallExt, firstGroup);
  box(4.4, 3.0, 0.6, 0, 12.6, -19.7, MAT.wallExt, firstGroup);
  box(4.4, 2.3, 0.6, 0, 19.75, -19.7, MAT.wallExt, firstGroup);
  addWindow(4.4, 4.5, 0, 16.35, -19.7, firstGroup);

  // First Floor Front Elevation + INTERACTIVE Sliding Glass Balcony Door
  box(1.5, 9.8, 0.6, -4.95, 16.0, 16.6, MAT.wallAccent, firstGroup);
  box(5.2, 2.2, 0.6, -1.6, 19.8, 16.6, MAT.wallExt, firstGroup);
  box(1.5, 9.8, 0.6, 1.75, 16.0, 16.6, MAT.wallExt, firstGroup);
  box(3.5, 9.8, 0.6, 4.25, 16.0, 16.6, MAT.wallCharcoal, firstGroup);

  // Fixed Left Glass Panel
  box(2.6, 7.6, 0.14, -2.9, 14.9, 16.52, MAT.glass, firstGroup, false, false);
  box(2.6, 0.18, 0.25, -2.9, 18.6, 16.52, MAT.steelDark, firstGroup, false);
  // Sliding Right Glass Door Panel
  const slideDoor = new THREE.Group();
  slideDoor.position.set(-0.3, 14.9, 16.7);
  box(2.6, 7.6, 0.14, 0, 0, 0, MAT.glass, slideDoor, false, false);
  box(2.6, 0.2, 0.22, 0, 3.7, 0, MAT.steelDark, slideDoor, false);
  box(2.6, 0.2, 0.22, 0, -3.7, 0, MAT.steelDark, slideDoor, false);
  box(0.2, 7.6, 0.22, -1.2, 0, 0, MAT.steelDark, slideDoor, false);
  box(0.2, 7.6, 0.22, 1.2, 0, 0, MAT.steelDark, slideDoor, false);
  box(0.14, 2.2, 0.32, 0.95, -0.4, 0.08, MAT.steelBrushed, slideDoor, false);
  tagGroup(slideDoor, 'balconyDoor');
  firstGroup.add(slideDoor);
  interactables.balconyDoor = { type: 'slideX', obj: slideDoor, open: false, closedX: -0.3, openX: -2.75, label: 'Balcony Slider', pos: new THREE.Vector3(-0.3, 14.5, 16.7) };

  // WPC Wooden Louvers & Box Frame
  for (let lx = 2.6; lx <= 5.5; lx += 0.42) box(0.16, 9.5, 0.35, lx, 16.0, 17.05, MAT.woodTeak, firstGroup, false);
  box(12.6, 0.65, 4.6, 0, 20.9, 18.6, MAT.wallCharcoal, firstGroup);
  box(0.65, 10.4, 4.6, -6.0, 16.0, 18.6, MAT.wallCharcoal, firstGroup);
  box(0.65, 10.4, 4.6, 6.0, 16.0, 18.6, MAT.wallAccent, firstGroup);
  box(11.4, 0.12, 4.2, 0, 20.52, 18.5, MAT.woodTeak, firstGroup, false, false);
  addLedStrip(1.8, -3.2, 20.42, 18.6, firstGroup);
  addLedStrip(1.8, 0.0, 20.42, 18.6, firstGroup);
  addLedStrip(1.8, 3.2, 20.42, 18.6, firstGroup);

  // Glass Balcony Railing
  box(11.4, 3.1, 0.14, 0, 12.75, 20.55, MAT.glass, firstGroup, false, false);
  box(11.6, 0.18, 0.26, 0, 14.35, 20.55, MAT.steelBrushed, firstGroup, false);
  for (let px = -5.4; px <= 5.4; px += 2.7) box(0.16, 3.25, 0.22, px, 12.75, 20.55, MAT.steelDark, firstGroup, false);

  // First Floor Interior Partitions
  box(4.6, 9.8, 0.38, -3.1, 16.0, -8.5, MAT.wallInt, firstGroup, false);
  box(3.2, 9.8, 0.38, 3.8, 16.0, -8.5, MAT.wallInt, firstGroup, false);
  box(4.0, 9.8, 0.38, -3.4, 16.0, 0.5, MAT.wallInt, firstGroup, false);
  box(4.0, 9.8, 0.38, -3.4, 16.0, -5.5, MAT.wallInt, firstGroup, false);
  box(0.38, 9.8, 3.2, -1.4, 16.0, -1.1, MAT.wallInt, firstGroup, false);
  box(3.0, 9.8, 0.38, 3.9, 16.0, -5.5, MAT.wallInt, firstGroup, false);
  box(0.38, 9.8, 3.0, 2.4, 16.0, -7.0, MAT.wallInt, firstGroup, false);
  box(7.8, 9.8, 0.38, -1.8, 16.0, 6.2, MAT.wallInt, firstGroup, false);

  // =========================================================================
  // 3. TERRACE, MUMTY, PERGOLA, TANK & SOLAR
  // =========================================================================
  box(12.2, 0.5, 11.4, 0, 21.1, -14.2, MAT.wallExt, terraceGroup);
  box(8.1, 0.5, 21.0, -2.05, 21.1, 2.0, MAT.wallExt, terraceGroup);
  box(3.8, 0.5, 7.5, 4.0, 21.1, -1.75, MAT.wallExt, terraceGroup);
  box(12.2, 0.5, 8.6, 0, 21.1, 16.5, MAT.wallExt, terraceGroup);

  box(12.2, 3.4, 0.45, 0, 23.0, 20.55, MAT.wallExt, terraceGroup);
  box(12.2, 3.4, 0.45, 0, 23.0, -19.75, MAT.wallExt, terraceGroup);
  box(0.45, 3.4, 40.5, -5.85, 23.0, 0.4, MAT.wallExt, terraceGroup);
  box(0.45, 3.4, 40.5, 5.85, 23.0, 0.4, MAT.wallExt, terraceGroup);
  box(8.0, 0.9, 0.16, 0, 23.5, 20.78, MAT.woodTeak, terraceGroup, false);
  addLedStrip(6.2, 0, 22.8, 20.9, terraceGroup);

  box(0.45, 7.8, 0.45, -5.6, 25.0, 20.4, MAT.wallCharcoal, terraceGroup, false);
  box(0.45, 7.8, 0.45, 5.6, 25.0, 20.4, MAT.wallCharcoal, terraceGroup, false);
  box(11.8, 0.55, 0.55, 0, 28.9, 20.4, MAT.wallCharcoal, terraceGroup, false);
  for (let px = -4.8; px <= 4.8; px += 1.2) box(0.22, 0.35, 5.2, px, 28.85, 18.0, MAT.woodTeak, terraceGroup, false);

  box(4.2, 8.4, 0.5, 3.8, 25.5, 12.5, MAT.wallExt, terraceGroup);
  box(4.2, 8.4, 0.5, 3.8, 25.5, 2.0, MAT.wallExt, terraceGroup);
  box(0.5, 8.4, 10.8, 5.7, 25.5, 7.25, MAT.wallExt, terraceGroup);
  box(0.5, 8.4, 6.8, 1.9, 25.5, 5.4, MAT.wallExt, terraceGroup);
  box(0.5, 2.4, 3.6, 1.9, 28.5, 10.6, MAT.wallExt, terraceGroup);
  box(4.6, 0.55, 11.4, 3.8, 29.8, 7.25, MAT.wallCharcoal, terraceGroup);
  addWindow(2.4, 4.5, 3.8, 25.8, 12.5, terraceGroup);

  box(3.4, 1.2, 0.3, 3.9, 21.9, -5.5, MAT.wallCharcoal, terraceGroup, false);
  box(3.4, 1.2, 0.3, 3.9, 21.9, -8.5, MAT.wallCharcoal, terraceGroup, false);
  box(0.3, 1.2, 3.2, 2.35, 21.9, -7.0, MAT.wallCharcoal, terraceGroup, false);
  box(3.2, 0.12, 3.2, 3.9, 22.55, -7.0, MAT.glass, terraceGroup, false, false);

  box(3.2, 1.4, 3.2, 3.8, 30.8, 4.8, MAT.wallCharcoal, terraceGroup, false);
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.55, 3.4, 14),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.2 })
  );
  tank.position.set(3.8, 33.2, 4.8);
  terraceGroup.add(tank);

  const solarMat = new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.18, metalness: 0.7 });
  for (let i = 0; i < 3; i++) {
    const pGroup = new THREE.Group();
    pGroup.position.set(-2.2 + i * 2.6, 22.8, -14.5);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 4.2), solarMat);
    panel.rotation.x = 0.32;
    pGroup.add(panel);
    box(0.15, 1.5, 0.15, 0, -0.7, 0, MAT.steelBrushed, pGroup, false);
    terraceGroup.add(pGroup);
  }

  return { houseRoot, groundGroup, firstGroup, terraceGroup, smartLights, ledFixtures, ceilingFans: [], interactables };
}
