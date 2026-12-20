import * as THREE from 'three';
import { MAT } from './materials.js';

export function buildHouseInteriors(house) {
  const { groundGroup, firstGroup, terraceGroup, ceilingFans, interactables } = house;

  const fabricSofa = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  const fabricCushion = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 });
  const fabricBed1 = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.85 });
  const fabricBed2 = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.85 });
  const fabricBed3 = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.85 });
  const linenWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
  const ceramicWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18 });
  const cabinetGloss = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25 });
  const tvScreenMat = new THREE.MeshStandardMaterial({ color: 0x090d16, emissive: 0x0ea5e9, emissiveIntensity: 0.0, roughness: 0.12, metalness: 0.3 });
  const rugMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.95 });
  const plantLeaf = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
  const potMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.75 });
  const scooterPaint = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.45 });
  const scooterLampMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xf59e0b, emissiveIntensity: 0.2 });
  const rubberBlack = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });

  function box(w, h, l, x, y, z, mat, parent) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function addCeilingFan(x, y, z, parent) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), MAT.steelDark);
    rod.position.y = -0.45; g.add(rod);
    const blades = new THREE.Group();
    blades.position.y = -0.95;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 10), MAT.wallCharcoal);
    blades.add(hub);
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 2.0), MAT.woodTeak);
      const ang = (i * Math.PI * 2) / 3;
      blade.position.set(Math.sin(ang) * 1.15, 0, Math.cos(ang) * 1.15);
      blade.rotation.y = ang;
      blades.add(blade);
    }
    g.add(blades);
    parent.add(g);
    ceilingFans.push(blades);
  }

  function addPlanter(x, y, z, parent, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.48 * scale, 0.34 * scale, 1.1 * scale, 8), potMat);
    pot.position.y = 0.55 * scale; g.add(pot);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85 * scale, 0), plantLeaf);
    bush.position.y = 1.65 * scale; g.add(bush);
    parent.add(g);
  }

  function addBed(x, y, z, rotY, duvetMat, parent) {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = rotY;
    box(6.4, 0.9, 5.6, 0, 0.45, 0, MAT.woodTeak, g);
    box(0.35, 3.6, 5.8, -3.1, 1.8, 0, MAT.wallCharcoal, g);
    box(6.0, 0.65, 5.2, 0.1, 1.2, 0, linenWhite, g);
    box(4.2, 0.72, 5.3, 1.0, 1.24, 0, duvetMat, g);
    box(1.1, 0.45, 2.1, -2.1, 1.72, -1.25, linenWhite, g);
    box(1.1, 0.45, 2.1, -2.1, 1.72, 1.25, linenWhite, g);
    box(1.3, 1.4, 1.3, -2.5, 0.7, -3.65, MAT.woodTeak, g);
    box(1.3, 1.4, 1.3, -2.5, 0.7, 3.65, MAT.woodTeak, g);
    parent.add(g);
  }

  function addStaircase(baseY, parent) {
    const steps = 14, totalRise = 10.35, stepH = totalRise / steps;
    const runStart = 11.4, runLen = 9.0, stepD = runLen / steps;
    for (let i = 0; i < steps; i++) {
      const sy = baseY + (i + 0.5) * stepH;
      const sz = runStart - i * stepD;
      box(2.75, stepH, stepD + 0.08, 3.9, sy, sz, MAT.wallInt, parent);
      box(2.82, 0.09, stepD + 0.16, 3.9, sy + stepH / 2 + 0.02, sz + 0.04, MAT.granite, parent);
    }
    const railLen = Math.hypot(runLen, totalRise);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, railLen, 6), MAT.steelBrushed);
    rail.position.set(2.6, baseY + totalRise / 2 + 2.9, runStart - runLen / 2);
    rail.rotation.x = Math.atan2(runLen, totalRise);
    parent.add(rail);
  }

  function addBathroom(baseY, parent) {
    box(1.4, 1.4, 1.8, -4.4, baseY + 0.7, -4.1, ceramicWhite, parent);
    box(1.4, 1.6, 0.6, -4.4, baseY + 1.8, -4.8, ceramicWhite, parent);
    box(1.4, 2.2, 2.4, -4.6, baseY + 1.1, -1.3, MAT.woodTeak, parent);
    box(1.2, 0.35, 1.8, -4.5, baseY + 2.38, -1.3, ceramicWhite, parent);
    box(0.08, 2.6, 2.0, -5.32, baseY + 4.4, -1.3, MAT.glass, parent);
  }

  // --- GROUND FLOOR ---
  const GF = 0.78;
  addStaircase(GF, groundGroup);

  // INTERACTIVE: Verandah Scooter (Tap to honk & flash headlight!)
  const scooter = new THREE.Group();
  scooter.position.set(-2.9, GF, 16.4); scooter.rotation.y = 0.35;
  const wGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.32, 12); wGeo.rotateZ(Math.PI / 2);
  const wFront = new THREE.Mesh(wGeo, rubberBlack); wFront.position.set(0, 0.65, 1.55); scooter.add(wFront);
  const wRear = new THREE.Mesh(wGeo, rubberBlack); wRear.position.set(0, 0.65, -1.35); scooter.add(wRear);
  box(1.3, 0.25, 2.4, 0, 0.75, 0.1, rubberBlack, scooter);
  box(1.45, 1.15, 2.1, 0, 1.45, -0.85, scooterPaint, scooter);
  box(1.25, 0.38, 2.2, 0, 2.15, -0.75, rubberBlack, scooter);
  box(1.35, 1.85, 0.65, 0, 1.8, 1.35, scooterPaint, scooter);
  box(2.15, 0.16, 0.22, 0, 3.05, 1.25, MAT.steelDark, scooter);
  box(0.55, 0.38, 0.35, 0, 3.05, 1.5, scooterLampMat, scooter);
  scooter.traverse(c => { if (c.isMesh) c.userData.interactId = 'scooter'; });
  groundGroup.add(scooter);
  interactables.scooter = { type: 'scooter', obj: scooter, lampMat: scooterLampMat, baseY: GF, bounce: 0, label: 'Scooter Horn', pos: new THREE.Vector3(-2.9, GF + 1.5, 16.4) };

  addPlanter(-4.8, GF, 14.0, groundGroup, 0.9);
  addPlanter(0.6, GF, 14.0, groundGroup, 0.85);

  // Living Hall + INTERACTIVE Smart TV
  box(2.4, 1.1, 6.2, -4.1, GF + 0.55, 7.6, fabricSofa, groundGroup);
  box(0.55, 2.4, 6.2, -5.05, GF + 1.2, 7.6, fabricSofa, groundGroup);
  box(2.2, 1.1, 2.2, -2.0, GF + 0.55, 9.6, fabricSofa, groundGroup);
  box(0.4, 0.95, 1.1, -4.5, GF + 1.45, 5.8, fabricCushion, groundGroup);
  box(0.4, 0.95, 1.1, -4.5, GF + 1.45, 7.6, fabricCushion, groundGroup);
  box(0.4, 0.95, 1.1, -4.5, GF + 1.45, 9.4, fabricCushion, groundGroup);
  box(3.4, 0.06, 4.6, -1.6, GF + 0.03, 6.6, rugMat, groundGroup);
  box(1.7, 0.95, 2.8, -1.7, GF + 0.48, 6.6, MAT.woodTeak, groundGroup);
  box(0.25, 5.6, 5.2, 2.15, GF + 3.4, 6.8, MAT.woodTeak, groundGroup);
  const tvMesh = box(0.22, 2.2, 3.8, 1.92, GF + 4.1, 6.8, tvScreenMat, groundGroup);
  tvMesh.userData.interactId = 'tv';
  interactables.tv = { type: 'tv', mat: tvScreenMat, on: true, label: 'Smart TV', pos: new THREE.Vector3(1.9, GF + 4.1, 6.8) };
  box(1.1, 1.0, 5.0, 1.65, GF + 0.5, 6.8, cabinetGloss, groundGroup);
  addCeilingFan(-1.5, 10.4, 7.2, groundGroup);

  // Modular Kitchen
  box(2.1, 2.65, 6.4, 4.35, GF + 1.32, -2.0, cabinetGloss, groundGroup);
  box(2.25, 0.16, 6.55, 4.3, GF + 2.7, -2.0, MAT.granite, groundGroup);
  box(2.4, 2.65, 2.0, 2.1, GF + 1.32, -4.2, cabinetGloss, groundGroup);
  box(2.5, 0.16, 2.15, 2.1, GF + 2.7, -4.2, MAT.granite, groundGroup);
  box(1.15, 2.2, 5.6, 4.82, GF + 6.4, -2.2, MAT.woodTeak, groundGroup);
  box(1.4, 0.14, 2.1, 4.3, GF + 2.85, -2.2, MAT.steelDark, groundGroup);
  box(1.3, 1.4, 2.3, 4.6, GF + 5.3, -2.2, MAT.steelDark, groundGroup);
  box(0.75, 2.6, 0.85, 4.85, GF + 7.2, -2.2, MAT.steelDark, groundGroup);
  box(1.3, 0.12, 1.7, 2.1, GF + 2.82, -4.2, MAT.steelBrushed, groundGroup);
  box(2.1, 5.6, 2.1, 4.3, GF + 2.8, 0.9, MAT.steelBrushed, groundGroup);

  addBathroom(GF, groundGroup);
  addBed(-2.1, GF, -14.2, 0, fabricBed1, groundGroup);
  box(1.9, 7.6, 6.6, 4.4, GF + 3.8, -14.2, MAT.woodTeak, groundGroup);
  addCeilingFan(0, 10.4, -14.2, groundGroup);

  // --- FIRST FLOOR ---
  const FF = 11.16;
  addStaircase(FF, firstGroup);
  [-3.2, -0.6].forEach(cx => {
    box(1.5, 1.1, 1.5, cx, FF + 0.55, 18.8, MAT.woodTeak, firstGroup);
    box(1.5, 1.3, 0.3, cx, FF + 1.5, 18.15, MAT.woodTeak, firstGroup);
    box(1.3, 0.25, 1.3, cx, FF + 1.2, 18.8, fabricCushion, firstGroup);
  });
  addPlanter(3.8, FF, 18.9, firstGroup, 1.0);
  addBed(-2.2, FF, 11.6, 0, fabricBed2, firstGroup);
  box(1.5, 2.4, 3.4, 1.1, FF + 1.2, 11.8, MAT.woodTeak, firstGroup);
  box(5.0, 7.4, 1.7, -2.4, FF + 3.7, 7.3, cabinetGloss, firstGroup);
  addCeilingFan(-1.5, 20.6, 11.6, firstGroup);

  box(2.1, 1.1, 4.2, -4.2, FF + 0.55, 3.4, fabricSofa, firstGroup);
  box(0.5, 2.2, 4.2, -5.05, FF + 1.1, 3.4, fabricSofa, firstGroup);
  addBathroom(FF, firstGroup);

  addBed(-2.1, FF, -14.2, 0, fabricBed3, firstGroup);
  box(1.9, 7.6, 6.6, 4.4, FF + 3.8, -14.2, MAT.wallCharcoal, firstGroup);
  addCeilingFan(0, 20.6, -14.2, firstGroup);

  // --- TERRACE ---
  const TF = 21.35;
  box(5.4, 1.1, 2.0, -1.8, TF + 0.55, 17.8, MAT.woodTeak, terraceGroup);
  box(5.0, 0.28, 1.7, -1.8, TF + 1.24, 17.8, fabricCushion, terraceGroup);
  addPlanter(-4.8, TF, 19.3, terraceGroup, 1.1);
  addPlanter(4.6, TF, 19.3, terraceGroup, 1.1);
}
