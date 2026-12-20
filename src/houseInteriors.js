import * as THREE from 'three';
import { MAT } from './materials.js';

export function buildHouseInteriors(house) {
  const { groundGroup, firstGroup, terraceGroup, facadeLights } = house;

  // Interior Furniture Materials
  const fabricSofa = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  const fabricCushion = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 });
  const fabricBed1 = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.85 });
  const fabricBed2 = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.85 });
  const fabricBed3 = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.85 });
  const linenWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
  const ceramicWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, metalness: 0.05 });
  const cabinetGloss = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.1 });
  const screenBlack = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.12, metalness: 0.4 });
  const rugMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.95 });
  const plantLeaf = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
  const potMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.75 });
  const scooterPaint = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.45 });
  const rubberBlack = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });

  function box(w, h, l, x, y, z, mat, parent, cast = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function addRoomLight(x, y, z, parent, intensity = 10) {
    const pt = new THREE.PointLight(0xfff1d0, intensity, 16, 1.8);
    pt.position.set(x, y, z);
    parent.add(pt);
    facadeLights.push({ light: pt, baseIntensity: intensity, strip: null });
  }

  // Reusable: Modern Ceiling Fan
  function addCeilingFan(x, y, z, parent) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), MAT.steelDark);
    rod.position.y = -0.45; g.add(rod);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 16), MAT.wallCharcoal);
    hub.position.y = -0.95; g.add(hub);
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 2.0), MAT.woodTeak);
      const ang = (i * Math.PI * 2) / 3;
      blade.position.set(Math.sin(ang) * 1.15, -0.95, Math.cos(ang) * 1.15);
      blade.rotation.y = ang;
      g.add(blade);
    }
    parent.add(g);
  }

  // Reusable: Potted Plant
  function addPlanter(x, y, z, parent, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.48 * scale, 0.34 * scale, 1.1 * scale, 12), potMat);
    pot.position.y = 0.55 * scale; pot.castShadow = true; g.add(pot);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85 * scale, 1), plantLeaf);
    bush.position.y = 1.65 * scale; bush.castShadow = true; g.add(bush);
    parent.add(g);
  }

  // Reusable: Modern Bed (Headboard faces -X by default, rotY to orient)
  function addBed(x, y, z, rotY, duvetMat, parent) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    // Wooden frame + Headboard
    box(6.4, 0.9, 5.6, 0, 0.45, 0, MAT.woodTeak, g);
    box(0.35, 3.6, 5.8, -3.1, 1.8, 0, MAT.wallCharcoal, g);
    // Mattress + Duvet
    box(6.0, 0.65, 5.2, 0.1, 1.2, 0, linenWhite, g);
    box(4.2, 0.72, 5.3, 1.0, 1.24, 0, duvetMat, g);
    // Pillows
    box(1.1, 0.45, 2.1, -2.1, 1.72, -1.25, linenWhite, g);
    box(1.1, 0.45, 2.1, -2.1, 1.72, 1.25, linenWhite, g);
    // Side Tables
    box(1.3, 1.4, 1.3, -2.5, 0.7, -3.65, MAT.woodTeak, g);
    box(1.3, 1.4, 1.3, -2.5, 0.7, 3.65, MAT.woodTeak, g);
    parent.add(g);
  }

  // Reusable: Granite Staircase with Stainless Steel Handrail
  function addStaircase(baseY, parent) {
    const steps = 16;
    const totalRise = 10.35;
    const stepH = totalRise / steps;
    const runStart = 11.4;
    const runLen = 9.0;
    const stepD = runLen / steps;

    for (let i = 0; i < steps; i++) {
      const sy = baseY + (i + 0.5) * stepH;
      const sz = runStart - i * stepD;
      // Concrete riser + Black granite tread
      box(2.75, stepH, stepD + 0.08, 3.9, sy, sz, MAT.wallInt, parent);
      box(2.82, 0.09, stepD + 0.16, 3.9, sy + stepH / 2 + 0.02, sz + 0.04, MAT.granite, parent);
      // SS vertical balusters every 3rd step
      if (i % 3 === 0 || i === steps - 1) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 8), MAT.steelBrushed);
        post.position.set(2.6, sy + stepH / 2 + 1.45, sz);
        parent.add(post);
      }
    }
    // Sloped Brushed Steel Handrail
    const railLen = Math.hypot(runLen, totalRise);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, railLen, 10), MAT.steelBrushed);
    rail.position.set(2.6, baseY + totalRise / 2 + 2.9, runStart - runLen / 2);
    rail.rotation.x = Math.atan2(runLen, totalRise);
    parent.add(rail);
  }

  // Reusable: Bathroom Fittings (WC, Vanity Sink, Mirror, Shower)
  function addBathroom(baseY, parent) {
    // Ceramic WC
    box(1.4, 1.4, 1.8, -4.4, baseY + 0.7, -4.1, ceramicWhite, parent);
    box(1.4, 1.6, 0.6, -4.4, baseY + 1.8, -4.8, ceramicWhite, parent);
    // Vanity Cabinet + Basin + Mirror
    box(1.4, 2.2, 2.4, -4.6, baseY + 1.1, -1.3, MAT.woodTeak, parent);
    box(1.2, 0.35, 1.8, -4.5, baseY + 2.38, -1.3, ceramicWhite, parent);
    box(0.08, 2.6, 2.0, -5.32, baseY + 4.4, -1.3, MAT.glass, parent, false);
    // Chrome Shower Pipe
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.5, 8), MAT.steelBrushed);
    pipe.position.set(-2.6, baseY + 4.8, -4.9);
    parent.add(pipe);
  }

  // =========================================================================
  // 1. GROUND FLOOR INTERIORS (Floor Top Y = 0.78)
  // =========================================================================
  const GF = 0.78;
  addStaircase(GF, groundGroup);

  // Verandah: Detailed Indian Scooter (Activa Style) + Planters
  const scooter = new THREE.Group();
  scooter.position.set(-2.9, GF, 16.4);
  scooter.rotation.y = 0.35;
  // Wheels
  const wGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.32, 16);
  wGeo.rotateZ(Math.PI / 2);
  const wFront = new THREE.Mesh(wGeo, rubberBlack); wFront.position.set(0, 0.65, 1.55); scooter.add(wFront);
  const wRear = new THREE.Mesh(wGeo, rubberBlack); wRear.position.set(0, 0.65, -1.35); scooter.add(wRear);
  // Floorboard, Rear Body, Seat, Front Apron, Handlebar & Headlight
  box(1.3, 0.25, 2.4, 0, 0.75, 0.1, rubberBlack, scooter);
  box(1.45, 1.15, 2.1, 0, 1.45, -0.85, scooterPaint, scooter);
  box(1.25, 0.38, 2.2, 0, 2.15, -0.75, rubberBlack, scooter);
  box(1.35, 1.85, 0.65, 0, 1.8, 1.35, scooterPaint, scooter);
  box(2.15, 0.16, 0.22, 0, 3.05, 1.25, MAT.steelDark, scooter);
  box(0.55, 0.38, 0.35, 0, 3.05, 1.5, MAT.ledWarm, scooter, false);
  groundGroup.add(scooter);

  addPlanter(-4.8, GF, 14.0, groundGroup, 0.9);
  addPlanter(0.6, GF, 14.0, groundGroup, 0.85);

  // Living Hall (X: -5.4..2.3, Z: 2.2..12.7)
  // L-Shaped Sofa against West Wall
  box(2.4, 1.1, 6.2, -4.1, GF + 0.55, 7.6, fabricSofa, groundGroup);
  box(0.55, 2.4, 6.2, -5.05, GF + 1.2, 7.6, fabricSofa, groundGroup);
  box(2.2, 1.1, 2.2, -2.0, GF + 0.55, 9.6, fabricSofa, groundGroup); // Chaise L-return
  // Accent Cushions
  box(0.4, 0.95, 1.1, -4.5, GF + 1.45, 5.8, fabricCushion, groundGroup);
  box(0.4, 0.95, 1.1, -4.5, GF + 1.45, 7.6, fabricCushion, groundGroup);
  box(0.4, 0.95, 1.1, -4.5, GF + 1.45, 9.4, fabricCushion, groundGroup);
  // Rug & Wooden Coffee Table
  box(3.4, 0.06, 4.6, -1.6, GF + 0.03, 6.6, rugMat, groundGroup, false);
  box(1.7, 0.95, 2.8, -1.7, GF + 0.48, 6.6, MAT.woodTeak, groundGroup);
  box(1.6, 0.08, 2.7, -1.7, GF + 0.98, 6.6, MAT.glass, groundGroup, false);
  // Under-Stair Feature TV Wall (X = 1.9, facing sofa)
  box(0.25, 5.6, 5.2, 2.15, GF + 3.4, 6.8, MAT.woodTeak, groundGroup);
  box(0.22, 2.2, 3.8, 1.92, GF + 4.1, 6.8, screenBlack, groundGroup); // 55" Smart TV
  box(1.1, 1.0, 5.0, 1.65, GF + 0.5, 6.8, cabinetGloss, groundGroup); // Floating console
  addCeilingFan(-1.5, 10.4, 7.2, groundGroup);
  addRoomLight(-1.5, 9.5, 7.2, groundGroup, 12);

  // Modular Kitchen (X: 1.0..5.4, Z: -5.3..1.8)
  // L-Shaped Counter + Granite Top
  box(2.1, 2.65, 6.4, 4.35, GF + 1.32, -2.0, cabinetGloss, groundGroup);
  box(2.25, 0.16, 6.55, 4.3, GF + 2.7, -2.0, MAT.granite, groundGroup);
  box(2.4, 2.65, 2.0, 2.1, GF + 1.32, -4.2, cabinetGloss, groundGroup);
  box(2.5, 0.16, 2.15, 2.1, GF + 2.7, -4.2, MAT.granite, groundGroup);
  // Overhead Modular Wall Cabinets
  box(1.15, 2.2, 5.6, 4.82, GF + 6.4, -2.2, MAT.woodTeak, groundGroup);
  // Gas Hob & Chimney
  box(1.4, 0.14, 2.1, 4.3, GF + 2.85, -2.2, MAT.steelDark, groundGroup);
  box(1.3, 1.4, 2.3, 4.6, GF + 5.3, -2.2, MAT.steelDark, groundGroup);
  box(0.75, 2.6, 0.85, 4.85, GF + 7.2, -2.2, MAT.steelDark, groundGroup); // Chimney duct
  // Stainless Sink
  box(1.3, 0.12, 1.7, 2.1, GF + 2.82, -4.2, MAT.steelBrushed, groundGroup);
  // Double-Door Refrigerator
  box(2.1, 5.6, 2.1, 4.3, GF + 2.8, 0.9, MAT.steelBrushed, groundGroup);
  addRoomLight(1.8, 9.5, -2.0, groundGroup, 10);

  // Ground Floor Common Bath
  addBathroom(GF, groundGroup);

  // Ground Floor Rear Bedroom (X: -5.4..5.4, Z: -19.4..-8.7)
  addBed(-2.1, GF, -14.2, 0, fabricBed1, groundGroup);
  // Floor-to-Ceiling Sliding Wardrobe on East Wall
  box(1.9, 7.6, 6.6, 4.4, GF + 3.8, -14.2, MAT.woodTeak, groundGroup);
  box(0.08, 7.2, 3.1, 3.42, GF + 3.8, -12.5, cabinetGloss, groundGroup);
  box(0.08, 7.2, 3.1, 3.42, GF + 3.8, -15.8, cabinetGloss, groundGroup);
  addCeilingFan(0, 10.4, -14.2, groundGroup);
  addRoomLight(0, 9.5, -14.2, groundGroup, 11);

  // =========================================================================
  // 2. FIRST FLOOR INTERIORS (Floor Top Y = 11.16)
  // =========================================================================
  const FF = 11.16;
  addStaircase(FF, firstGroup);

  // Front Cantilevered Balcony Lounge (Z: 17.0..20.3)
  [-3.2, -0.6].forEach(cx => {
    box(1.5, 1.1, 1.5, cx, FF + 0.55, 18.8, MAT.woodTeak, firstGroup);
    box(1.5, 1.3, 0.3, cx, FF + 1.5, 18.15, MAT.woodTeak, firstGroup);
    box(1.3, 0.25, 1.3, cx, FF + 1.2, 18.8, fabricCushion, firstGroup);
  });
  const teaTable = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.5, 1.3, 14), MAT.wallCharcoal);
  teaTable.position.set(-1.9, FF + 0.65, 19.3); firstGroup.add(teaTable);
  addPlanter(3.8, FF, 18.9, firstGroup, 1.0);

  // Front Bedroom 2 / Guest Room (X: -5.4..2.1, Z: 6.4..16.3)
  addBed(-2.2, FF, 11.6, 0, fabricBed2, firstGroup);
  // Compact Study Desk + Chair
  box(1.5, 2.4, 3.4, 1.1, FF + 1.2, 11.8, MAT.woodTeak, firstGroup);
  box(1.1, 1.3, 1.1, -0.1, FF + 0.65, 11.8, fabricSofa, firstGroup);
  // Wardrobe along Partition Wall
  box(5.0, 7.4, 1.7, -2.4, FF + 3.7, 7.3, cabinetGloss, firstGroup);
  addCeilingFan(-1.5, 20.6, 11.6, firstGroup);
  addRoomLight(-1.5, 19.8, 11.6, firstGroup, 11);

  // First Floor Common Lobby (X: -5.4..2.1, Z: 0.7..6.0)
  box(2.1, 1.1, 4.2, -4.2, FF + 0.55, 3.4, fabricSofa, firstGroup);
  box(0.5, 2.2, 4.2, -5.05, FF + 1.1, 3.4, fabricSofa, firstGroup);
  box(1.4, 0.9, 2.2, -2.0, FF + 0.45, 3.4, MAT.woodTeak, firstGroup);
  addRoomLight(-1.6, 19.8, 3.4, firstGroup, 10);

  // First Floor Bath
  addBathroom(FF, firstGroup);

  // First Floor Rear Master Bedroom (X: -5.4..5.4, Z: -19.4..-8.7)
  addBed(-2.1, FF, -14.2, 0, fabricBed3, firstGroup);
  // Feature Slatted Accent Wall behind Master Bed Headboard
  for (let wz = -17.0; wz <= -11.4; wz += 0.55) {
    box(0.18, 7.2, 0.25, -5.3, FF + 3.6, wz, MAT.woodTeak, firstGroup);
  }
  // Master Wardrobe & Dresser
  box(1.9, 7.6, 6.6, 4.4, FF + 3.8, -14.2, MAT.wallCharcoal, firstGroup);
  box(0.08, 7.2, 3.1, 3.42, FF + 3.8, -12.5, MAT.woodTeak, firstGroup);
  box(0.08, 7.2, 3.1, 3.42, FF + 3.8, -15.8, MAT.woodTeak, firstGroup);
  addCeilingFan(0, 20.6, -14.2, firstGroup);
  addRoomLight(0, 19.8, -14.2, firstGroup, 12);

  // =========================================================================
  // 3. TERRACE SIT-OUT UNDER PERGOLA (Floor Top Y = 21.35)
  // =========================================================================
  const TF = 21.35;
  box(5.4, 1.1, 2.0, -1.8, TF + 0.55, 17.8, MAT.woodTeak, terraceGroup);
  box(5.4, 1.3, 0.35, -1.8, TF + 1.55, 16.95, MAT.woodTeak, terraceGroup);
  box(5.0, 0.28, 1.7, -1.8, TF + 1.24, 17.8, fabricCushion, terraceGroup);
  addPlanter(-4.8, TF, 19.3, terraceGroup, 1.1);
  addPlanter(4.6, TF, 19.3, terraceGroup, 1.1);
}
