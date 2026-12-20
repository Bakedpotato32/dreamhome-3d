import * as THREE from 'three';

// --- CORE SCENE & RENDERER ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.FogExp2(0x9bd7f0, 0.0042);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 450);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

// --- LIGHTING & SKY ---
const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x4d7c0f, 0.85);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.5);
sunLight.position.set(45, 70, 35);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 200;
const d = 55;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
scene.add(sunLight);

const sunMesh = new THREE.Mesh(
  new THREE.SphereGeometry(6, 16, 16),
  new THREE.MeshBasicMaterial({ color: 0xfef08a })
);
sunMesh.position.set(110, 120, -100);
scene.add(sunMesh);

// Stars for Night Mode
const starGeo = new THREE.BufferGeometry();
const starPos = [];
for (let i = 0; i < 400; i++) {
  const r = 180 + Math.random() * 60;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.random() * Math.PI * 0.45;
  starPos.push(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) + 15, r * Math.sin(phi) * Math.sin(theta));
}
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, transparent: true, opacity: 0 });
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

// --- MATERIALS ---
const exteriorWallMat = new THREE.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.78 });
const interiorWallMat = new THREE.MeshStandardMaterial({ color: 0xfafaf9, roughness: 0.85 });
const accentTrimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
const floorTileMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.45 });
const woodMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.65 });
const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, roughness: 0.1, metalness: 0.3 });
const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.75, roughness: 0.3 });
const graniteMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.2 });

// --- COLLIDERS & INTERACTABLES ---
const wallColliders = []; // { minX, maxX, minZ, maxZ, minY, maxY }
const doors = []; // { pivot, open, targetAngle, x, y, z }
const houseLights = [];
const diyas = []; // { mesh, collected, baseY }
const fireworks = [];

function addBox(w, h, l, x, y, z, mat, collide = false, parent = scene) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  if (collide) {
    wallColliders.push({
      minX: x - w / 2, maxX: x + w / 2,
      minY: y - h / 2, maxY: y + h / 2,
      minZ: z - l / 2, maxZ: z + l / 2
    });
  }
  return m;
}

function addDoor(w, h, x, y, z, rotY = 0, isGate = false) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);
  pivot.rotation.y = rotY;
  const leaf = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, 0.22),
    isGate ? metalMat : woodMat
  );
  leaf.position.set(w / 2, h / 2, 0);
  leaf.castShadow = true;
  pivot.add(leaf);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8 }));
  knob.position.set(w - 0.35, h * 0.48, 0.18);
  pivot.add(knob);
  scene.add(pivot);
  doors.push({ pivot, open: false, baseRot: rotY, x, y, z });
}

function addHouseLight(x, y, z, color = 0xfff3c4, intensity = 16, dist = 18) {
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 8, 8),
    new THREE.MeshBasicMaterial({ color })
  );
  bulb.position.set(x, y, z);
  scene.add(bulb);
  const pt = new THREE.PointLight(color, intensity, dist, 1.6);
  pt.position.set(x, y - 0.3, z);
  scene.add(pt);
  houseLights.push({ light: pt, bulb, maxIntensity: intensity });
}

// --- ENVIRONMENT: VALLEY, MOUNTAINS, RIVER, BRIDGE, ROAD, TREES ---
const groundGeo = new THREE.PlaneGeometry(340, 340, 48, 48);
groundGeo.rotateX(-Math.PI / 2);
const posAttr = groundGeo.attributes.position;
for (let i = 0; i < posAttr.count; i++) {
  const gx = posAttr.getX(i);
  const gz = posAttr.getZ(i);
  // Keep plot, road, and river flat
  const nearPlot = Math.abs(gx) < 22 && Math.abs(gz) < 34;
  const nearRoad = gz > 20 && gz < 36;
  const nearRiver = gx < -20 && gx > -48;
  if (!nearPlot && !nearRoad && !nearRiver) {
    const dist = Math.hypot(gx, gz);
    const hill = Math.sin(gx * 0.04) * Math.cos(gz * 0.04) * Math.min(10, Math.max(0, (dist - 30) * 0.14));
    posAttr.setY(i, Math.max(0, hill));
  }
}
groundGeo.computeVertexNormals();
const groundMesh = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.95 }));
groundMesh.receiveShadow = true;
scene.add(groundMesh);

// Paved Road in front of the house
addBox(220, 0.12, 11, 0, 0.06, 28, new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 }));
for (let rx = -90; rx <= 90; rx += 12) {
  addBox(5, 0.14, 0.35, rx, 0.08, 28, new THREE.MeshBasicMaterial({ color: 0xfef08a }));
}

// Flowing River on the West side (x = -34)
const riverGeo = new THREE.PlaneGeometry(18, 320, 12, 48);
riverGeo.rotateX(-Math.PI / 2);
const riverMat = new THREE.MeshStandardMaterial({
  color: 0x0284c7, roughness: 0.15, metalness: 0.45, transparent: true, opacity: 0.88
});
const riverMesh = new THREE.Mesh(riverGeo, riverMat);
riverMesh.position.set(-34, 0.08, 0);
scene.add(riverMesh);

// Riverbanks (sandy pebbles)
addBox(3.5, 0.25, 320, -24.5, 0.1, 0, new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.95 }));
addBox(3.5, 0.25, 320, -43.5, 0.1, 0, new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.95 }));

// Wooden Bridge across the river at z = 28 (connects road)
addBox(24, 0.5, 9, -34, 0.8, 28, woodMat);
addBox(24, 2.2, 0.4, -34, 2.1, 23.8, darkWoodMat, true);
addBox(24, 2.2, 0.4, -34, 2.1, 32.2, darkWoodMat, true);

// Distant Mountains Ring
const mountainMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.95, flatShading: true });
const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6, flatShading: true });
for (let i = 0; i < 26; i++) {
  const angle = (i / 26) * Math.PI * 2;
  const dist = 125 + (i % 3) * 24;
  const h = 38 + (i % 5) * 14;
  const r = 24 + (i % 4) * 8;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mountainMat);
  cone.position.set(Math.cos(angle) * dist, h / 2 - 2, Math.sin(angle) * dist);
  scene.add(cone);
  if (h > 55) {
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.34, h * 0.32, 6), snowMat);
    cap.position.set(cone.position.x, h * 0.82 - 2, cone.position.z);
    scene.add(cap);
  }
}

// Trees & Streetlamps
function createTree(x, z, scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * scale, 0.7 * scale, 6 * scale, 6), darkWoodMat);
  trunk.position.y = 3 * scale;
  trunk.castShadow = true;
  g.add(trunk);
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85, flatShading: true });
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2 * scale, 0), foliageMat);
  c1.position.y = 6.8 * scale;
  c1.castShadow = true;
  g.add(c1);
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.3 * scale, 0), foliageMat);
  c2.position.set(1.2 * scale, 8.2 * scale, 0.6 * scale);
  g.add(c2);
  g.position.set(x, 0, z);
  scene.add(g);
}

const treeSpots = [
  [16, 12], [20, -4], [15, -22], [26, -15], [-16, -18], [-17, 6],
  [-52, 12], [-56, -8], [-50, 36], [28, 38], [-12, 42], [6, -34], [-18, -36]
];
treeSpots.forEach(([tx, tz], idx) => createTree(tx, tz, 0.9 + (idx % 3) * 0.25));

[-14, 14].forEach(lx => {
  addBox(0.35, 11, 0.35, lx, 5.5, 22, metalMat, true);
  addHouseLight(lx, 11.2, 22, 0xfde68a, 24, 28);
});

// --- THE 12' x 40' TWO-STORY INDIAN HOUSE ---
// Plot bounds: X in [-6, +6] (12 ft), Z in [-20, +20] (40 ft)
// Ground Floor: Y = 0.4 -> 10.4 | First Floor: Y = 10.4 -> 20.4 | Terrace: Y = 20.4

// Plinth & Ground Floor Slab
addBox(12.6, 0.5, 40.6, 0, 0.25, 0, accentTrimMat);
addBox(12, 0.15, 40, 0, 0.52, 0, floorTileMat);

// Front Compound Wall & 4' Entry Gate (z = 20, gate on right side x = 2 to 6)
addBox(8, 4.5, 0.6, -2, 2.75, 19.7, exteriorWallMat, true);
addBox(0.7, 5.2, 0.8, 2.0, 3.1, 19.7, accentTrimMat, true);
addBox(0.7, 5.2, 0.8, 5.8, 3.1, 19.7, accentTrimMat, true);
addDoor(3.4, 4.5, 2.3, 0.55, 19.7, 0, true);

// Parked Indian Scooter in Front Verandah (x = -3.2, z = 16.5)
const scooter = new THREE.Group();
scooter.position.set(-3.2, 0.6, 16.5);
scooter.rotation.y = 0.3;
const scBody = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.5, 3.8), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.4, roughness: 0.3 }));
scBody.position.y = 1.2;
scooter.add(scBody);
const scSeat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 1.8), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
scSeat.position.set(0, 2.1, -0.5);
scooter.add(scSeat);
const scHandle = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.2, 0.25), metalMat);
scHandle.position.set(0, 3.0, 1.5);
scooter.add(scHandle);
scene.add(scooter);

// GROUND FLOOR WALLS (Height 10 ft: y = 0.5 to 10.5)
// Left Outer Wall (x = -5.75) & Right Outer Wall (x = 5.75)
addBox(0.5, 10, 33.5, -5.75, 5.5, -3.25, exteriorWallMat, true);
addBox(0.5, 10, 33.5, 5.75, 5.5, -3.25, exteriorWallMat, true);
// Rear Outer Wall (z = -19.75)
addBox(12, 10, 0.5, 0, 5.5, -19.75, exteriorWallMat, true);

// Front Hall Wall (z = 13) with Main Door opening (x = 0.2 to 3.4)
addBox(6.2, 10, 0.5, -2.9, 5.5, 13, exteriorWallMat, true);
addBox(2.6, 10, 0.5, 4.7, 5.5, 13, exteriorWallMat, true);
addBox(3.4, 2.8, 0.5, 1.8, 9.1, 13, exteriorWallMat);
addDoor(3.1, 7.1, 0.25, 0.55, 13, 0, false);

// Hall-to-Kitchen Partition (z = 2) with open passage (x = -2 to +2)
addBox(3.8, 10, 0.4, -3.9, 5.5, 2, interiorWallMat, true);
addBox(3.8, 10, 0.4, 3.9, 5.5, 2, interiorWallMat, true);

// Rear Bedroom Partition (z = -9) with doorway (x = -1.5 to +1.5)
addBox(4.3, 10, 0.4, -3.65, 5.5, -9, interiorWallMat, true);
addBox(4.3, 10, 0.4, 3.65, 5.5, -9, interiorWallMat, true);
addDoor(2.8, 7.0, -1.4, 0.55, -9, 0, false);

// Ground Floor Furniture
// Hall Sofa & Center Table
addBox(2.2, 1.4, 5.5, -4.2, 1.25, 7.5, new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.8 }), true);
addBox(0.5, 2.5, 5.5, -5.1, 1.8, 7.5, new THREE.MeshStandardMaterial({ color: 0x115e59 }));
addBox(1.8, 1.0, 3.0, -1.8, 1.05, 7.5, woodMat);
// Kitchen Counter & Stove (x = 3.8, z = -3.5)
addBox(2.4, 2.7, 6.5, 4.2, 1.9, -3.5, graniteMat, true);
addBox(1.6, 0.2, 2.2, 4.2, 3.35, -3.5, metalMat);
// Rear Bedroom Bed & Wardrobe
addBox(5.5, 1.4, 6.5, -2.5, 1.25, -15, new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.85 }), true);
addBox(4.8, 0.5, 1.2, -2.5, 2.1, -17.5, interiorWallMat); // Pillows
addBox(1.8, 7.0, 5.0, 4.5, 4.0, -14.5, woodMat, true);

// Ground Floor Lights
addHouseLight(0, 9.8, 16.5, 0xfff3c4, 15, 18); // Verandah
addHouseLight(-1, 9.8, 7.5, 0xfff7ed, 18, 18); // Hall
addHouseLight(0, 9.8, -3.5, 0xfff7ed, 16, 16); // Kitchen
addHouseLight(0, 9.8, -14.5, 0xfef3c7, 16, 16); // Rear Bedroom

// --- STAIRCASES (Walkable Ramps + Visual Steps) ---
// Ground -> First Floor (along right side x = 2.6 to 5.4, z = 11.5 down to 2.5)
function buildStairs(baseY) {
  const steps = 14;
  for (let i = 0; i < steps; i++) {
    const sy = baseY + (i + 0.5) * (10 / steps);
    const sz = 11.5 - i * (9 / steps);
    addBox(2.8, 10 / steps, 0.72, 4.0, sy, sz, accentTrimMat);
  }
}
buildStairs(0.5);
buildStairs(10.5);

// --- FIRST FLOOR SLAB (Leave stairwell cutout x: 2.4..5.6, z: 2.2..12.0) ---
addBox(12.2, 0.5, 22.5, 0, 10.5, -8.75, floorTileMat); // Rear half
addBox(8.2, 0.5, 10.0, -2.0, 10.5, 7.5, floorTileMat);  // Left of stairwell
addBox(12.2, 0.5, 8.2, 0, 10.5, 16.6, floorTileMat);    // Front + Cantilevered Balcony (extends to z=20.7)

// First Floor Outer Walls (y = 10.75 -> 20.5)
addBox(0.5, 9.8, 36.5, -5.75, 15.65, -1.75, exteriorWallMat, true);
addBox(0.5, 9.8, 36.5, 5.75, 15.65, -1.75, exteriorWallMat, true);
addBox(12, 9.8, 0.5, 0, 15.65, -19.75, exteriorWallMat, true);

// First Floor Front Wall (z = 16.5) with Balcony Door (x = -1.5 to +1.5)
addBox(4.5, 9.8, 0.5, -3.75, 15.65, 16.5, exteriorWallMat, true);
addBox(4.5, 9.8, 0.5, 3.75, 15.65, 16.5, exteriorWallMat, true);
addBox(3.2, 2.6, 0.5, 0, 19.2, 16.5, exteriorWallMat);
addDoor(2.9, 7.0, -1.45, 10.75, 16.5, 0, false);

// First Floor Cantilevered Balcony Glass Railing (z = 20.5)
addBox(12, 3.2, 0.18, 0, 12.35, 20.5, glassMat, true);
addBox(12.2, 0.25, 0.3, 0, 13.95, 20.5, metalMat);
addBox(0.18, 3.2, 4.2, -5.85, 12.35, 18.5, glassMat, true);
addBox(0.18, 3.2, 4.2, 5.85, 12.35, 18.5, glassMat, true);

// First Floor Master Bedroom Bed & Lights
addBox(5.5, 1.4, 6.5, -2.5, 11.45, -14.5, new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.85 }), true);
addHouseLight(0, 19.8, 18.5, 0xfef08a, 16, 18); // Balcony
addHouseLight(0, 19.8, 6.0, 0xfff7ed, 16, 18);  // Lobby
addHouseLight(0, 19.8, -14.5, 0xfef3c7, 16, 18); // Master Bedroom

// --- TERRACE / ROOF SLAB (y = 20.5) ---
addBox(12.2, 0.5, 22.5, 0, 20.5, -8.75, floorTileMat);
addBox(8.2, 0.5, 10.0, -2.0, 20.5, 7.5, floorTileMat);
addBox(12.2, 0.5, 8.2, 0, 20.5, 16.6, floorTileMat);

// Terrace Parapet Walls
addBox(12.2, 3.2, 0.45, 0, 22.3, 20.5, exteriorWallMat, true);
addBox(12.2, 3.2, 0.45, 0, 22.3, -19.75, exteriorWallMat, true);
addBox(0.45, 3.2, 40.5, -5.85, 22.3, 0.4, exteriorWallMat, true);
addBox(0.45, 3.2, 40.5, 5.85, 22.3, 0.4, exteriorWallMat, true);

// Overhead Black Water Tank (Sintex style) on Terrace
addBox(4.0, 2.0, 4.0, -3.0, 21.75, -15.5, accentTrimMat, true);
const tank = new THREE.Mesh(
  new THREE.CylinderGeometry(1.7, 1.7, 3.8, 16),
  new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
);
tank.position.set(-3.0, 24.6, -15.5);
tank.castShadow = true;
scene.add(tank);

// Solar Panels on Terrace
for (let s = 0; s < 2; s++) {
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.15, 2.6),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.7, roughness: 0.2 })
  );
  panel.position.set(2.5, 22.2, -13 - s * 4);
  panel.rotation.x = 0.35;
  scene.add(panel);
}

// Terrace String Fairy Lights
for (let tz = -18; tz <= 18; tz += 6) {
  addHouseLight(-5.6, 24.1, tz, 0xf59e0b, 8, 12);
  addHouseLight(5.6, 24.1, tz, 0xec4899, 8, 12);
}

// --- 10 COLLECTIBLE GOLDEN DIYAS ---
const diyaCoords = [
  [0, 1.5, 16.5],     // 1. Verandah
  [-1.5, 1.5, 7.5],   // 2. Hall
  [2.2, 1.5, -3.5],   // 3. Kitchen
  [0, 1.5, -15.0],    // 4. Rear Bedroom
  [0, 11.7, 18.8],    // 5. 1st Floor Balcony
  [-1.5, 11.7, 4.0],  // 6. 1st Floor Lobby
  [0, 11.7, -14.5],   // 7. Master Bedroom
  [0, 21.7, 16.0],    // 8. Terrace Front
  [0, 21.7, -11.0],   // 9. Terrace Tank Area
  [-34, 2.1, 28.0]    // 10. River Bridge!
];

const diyaBowlMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4, metalness: 0.5 });
const diyaFlameMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

diyaCoords.forEach(([dx, dy, dz]) => {
  const g = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.45, 10), diyaBowlMat);
  bowl.rotation.x = Math.PI;
  g.add(bowl);
  const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), diyaFlameMat);
  flame.position.y = 0.45;
  g.add(flame);
  const glow = new THREE.PointLight(0xf59e0b, 10, 8);
  glow.position.y = 0.6;
  g.add(glow);
  g.position.set(dx, dy, dz);
  scene.add(g);
  diyas.push({ mesh: g, collected: false, baseY: dy });
});

// --- STYLIZED 3D PLAYER CHARACTER ---
const player = new THREE.Group();
const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.65), new THREE.MeshStandardMaterial({ color: 0x0ea5e9 }));
bodyMesh.position.y = 2.6;
bodyMesh.castShadow = true;
player.add(bodyMesh);

const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshStandardMaterial({ color: 0xfdba74 }));
headMesh.position.y = 4.05;
headMesh.castShadow = true;
player.add(headMesh);

const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
const legL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.7, 0.45), legMat);
legL.position.set(-0.28, 0.85, 0);
player.add(legL);
const legR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.7, 0.45), legMat);
legR.position.set(0.28, 0.85, 0);
player.add(legR);

player.position.set(0, 0.6, 23);
scene.add(player);

// --- GAME STATE & CONTROLS ---
let yaw = 0, pitch = -0.18;
let velY = 0, onGround = true;
let isSprinting = false;
let camMode = 0; // 0 = 3rd Person, 1 = 1st Person, 2 = Drone Free-Fly
let timeMode = 0; // 0 = Day, 1 = Sunset, 2 = Night
let lightsOn = true;
let collectedCount = 0;
let walkCycle = 0;

const joyInput = { x: 0, y: 0 };
const keys = {};

// Toast Helper
const toastEl = document.getElementById('toast');
let toastTimer;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

// Virtual Joystick (Touch + Mouse)
const joyZone = document.getElementById('joystick-zone');
const joyKnob = document.getElementById('joystick-knob');
let joyTouchId = null;

function updateJoy(clientX, clientY) {
  const rect = joyZone.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = clientX - cx, dy = clientY - cy;
  const maxR = 42;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  joyInput.x = dx / maxR;
  joyInput.y = dy / maxR;
}

joyZone.addEventListener('touchstart', e => {
  e.preventDefault();
  joyTouchId = e.changedTouches[0].identifier;
  updateJoy(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
});
window.addEventListener('touchmove', e => {
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) updateJoy(t.clientX, t.clientY);
  }
});
window.addEventListener('touchend', e => {
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) {
      joyTouchId = null; joyInput.x = 0; joyInput.y = 0;
      joyKnob.style.transform = 'translate(0px, 0px)';
    }
  }
});

// Right-Side Touch Drag to Look
let lookTouchId = null, lastLookX = 0, lastLookY = 0;
renderer.domElement.addEventListener('touchstart', e => {
  for (const t of e.changedTouches) {
    if (t.clientX > window.innerWidth * 0.35 && lookTouchId === null) {
      lookTouchId = t.identifier;
      lastLookX = t.clientX; lastLookY = t.clientY;
    }
  }
});
renderer.domElement.addEventListener('touchmove', e => {
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouchId) {
      yaw -= (t.clientX - lastLookX) * 0.0065;
      pitch = Math.max(-1.15, Math.min(0.85, pitch - (t.clientY - lastLookY) * 0.0055));
      lastLookX = t.clientX; lastLookY = t.clientY;
    }
  }
});
renderer.domElement.addEventListener('touchend', e => {
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouchId) lookTouchId = null;
  }
});

// Keyboard fallback (for testing in browser)
window.addEventListener('keydown', e => keys[e.code] = true);
window.addEventListener('keyup', e => keys[e.code] = false);

// UI Buttons
document.getElementById('btn-cam').onclick = () => {
  camMode = (camMode + 1) % 3;
  player.visible = camMode !== 1;
  document.getElementById('crosshair').style.display = camMode === 1 ? 'block' : 'none';
  showToast(['3rd-Person View', '1st-Person Walkthrough', 'Drone Free-Fly Mode'][camMode]);
};

document.getElementById('btn-time').onclick = () => {
  timeMode = (timeMode + 1) % 3;
  if (timeMode === 0) {
    scene.background.setHex(0x87ceeb); scene.fog.color.setHex(0x9bd7f0);
    sunLight.color.setHex(0xfff7ed); sunLight.intensity = 1.5; hemiLight.intensity = 0.85;
    sunMesh.position.set(110, 120, -100); starMat.opacity = 0;
    showToast('Morning Sunlight');
  } else if (timeMode === 1) {
    scene.background.setHex(0xfb923c); scene.fog.color.setHex(0xfdba74);
    sunLight.color.setHex(0xf97316); sunLight.intensity = 1.15; hemiLight.intensity = 0.5;
    sunMesh.position.set(-120, 28, -90); starMat.opacity = 0.25;
    showToast('Golden Sunset');
  } else {
    scene.background.setHex(0x0f172a); scene.fog.color.setHex(0x1e293b);
    sunLight.color.setHex(0x94a3b8); sunLight.intensity = 0.3; hemiLight.intensity = 0.22;
    sunMesh.position.set(90, 110, -100); starMat.opacity = 0.95;
    showToast('Starry Night');
  }
};

const paintPanel = document.getElementById('paint-panel');
document.getElementById('btn-paint').onclick = () => paintPanel.classList.toggle('open');
document.querySelectorAll('.swatch').forEach(sw => {
  sw.onclick = () => {
    exteriorWallMat.color.set(sw.dataset.color);
    showToast('Wall Paint Updated');
  };
});

document.getElementById('btn-lights').onclick = () => {
  lightsOn = !lightsOn;
  houseLights.forEach(h => {
    h.light.intensity = lightsOn ? h.maxIntensity : 0;
    h.bulb.visible = lightsOn;
  });
  showToast(lightsOn ? 'House Lights ON' : 'House Lights OFF');
};

document.getElementById('btn-sprint').onclick = (e) => {
  isSprinting = !isSprinting;
  e.currentTarget.classList.toggle('active', isSprinting);
};

document.getElementById('btn-jump').onclick = () => {
  if (onGround) { velY = 14.5; onGround = false; }
};

document.getElementById('btn-interact').onclick = () => {
  let toggled = false;
  doors.forEach(d => {
    const dist = Math.hypot(player.position.x - d.x, player.position.z - d.z) + Math.abs(player.position.y - d.y);
    if (dist < 6.5) {
      d.open = !d.open;
      toggled = true;
    }
  });
  showToast(toggled ? 'Door Toggled' : 'Walk closer to a door');
};

// --- FIREWORKS CELEBRATION ---
function spawnFirework(x, y, z) {
  const count = 45;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const vels = [];
  for (let i = 0; i < count; i++) {
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    vels.push(new THREE.Vector3((Math.random() - 0.5) * 18, (Math.random() - 0.3) * 18, (Math.random() - 0.5) * 18));
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const color = [0xf43f5e, 0xf59e0b, 0x38bdf8, 0x10b981, 0xa855f7][Math.floor(Math.random() * 5)];
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 1.1, transparent: true, opacity: 1 }));
  scene.add(pts);
  fireworks.push({ pts, vels, life: 1.6 });
}

// --- FLOOR HEIGHT & COLLISION ---
function getFloorHeight(x, z, currY) {
  // Bridge height
  if (x > -46 && x < -22 && z > 23.5 && z < 32.5) return 1.05;
  // Inside house footprint
  if (x > -6.1 && x < 6.1 && z > -20.2 && z < 20.8) {
    // Stairwell ramp (x: 2.4..5.6, z: 2.0..12.0)
    if (x > 2.4 && x < 5.6 && z >= 2.0 && z <= 12.0) {
      const t = THREE.MathUtils.clamp((11.5 - z) / 9.0, 0, 1);
      if (currY < 9.5) return 0.6 + t * 10.2;
      if (currY < 19.5) return 10.75 + t * 10.1;
    }
    if (currY >= 19.8) return 20.75;
    if (currY >= 9.8) return 10.75;
    return 0.6;
  }
  return 0.1;
}

function collidesWall(nx, ny, nz) {
  const r = 0.75;
  for (const c of wallColliders) {
    if (ny + 4.2 > c.minY && ny + 0.5 < c.maxY) {
      if (nx + r > c.minX && nx - r < c.maxX && nz + r > c.minZ && nz - r < c.maxZ) {
        return true;
      }
    }
  }
  return false;
}

// --- MAIN GAME LOOP ---
const clock = new THREE.Clock();
const zoneLabel = document.getElementById('zone-label');
const diyaCountEl = document.getElementById('diya-count');
let fwTimer = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // Animate River Ripples
  const rPos = riverGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const rx = rPos.getX(i), rz = rPos.getZ(i);
    rPos.setY(i, Math.sin(rz * 0.25 + t * 3.5 + rx * 0.3) * 0.14);
  }
  rPos.needsUpdate = true;

  // Animate Doors
  doors.forEach(d => {
    const target = d.open ? d.baseRot + Math.PI * 0.48 : d.baseRot;
    d.pivot.rotation.y += (target - d.pivot.rotation.y) * Math.min(1, dt * 8);
  });

  // Movement Input
  let mx = joyInput.x + (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
  let mz = joyInput.y + (keys['KeyS'] ? 1 : 0) - (keys['KeyW'] ? 1 : 0);
  const len = Math.hypot(mx, mz);
  if (len > 1) { mx /= len; mz /= len; }

  const speed = (isSprinting ? 17 : 10.5) * dt;
  const sinY = Math.sin(yaw), cosY = Math.cos(yaw);
  const dx = (mx * cosY + mz * sinY) * speed;
  const dz = (-mx * sinY + mz * cosY) * speed;

  if (camMode === 2) {
    // Drone Free-Fly
    camera.position.x += dx * 2.2;
    camera.position.z += dz * 2.2;
    camera.position.y = Math.max(2, camera.position.y - mz * Math.sin(pitch) * speed * 2.2);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
  } else {
    // Player Physics & Collision
    const nextX = player.position.x + dx;
    const nextZ = player.position.z + dz;
    if (!collidesWall(nextX, player.position.y, player.position.z)) player.position.x = nextX;
    if (!collidesWall(player.position.x, player.position.y, nextZ)) player.position.z = nextZ;

    velY -= 36 * dt;
    player.position.y += velY * dt;
    const floorY = getFloorHeight(player.position.x, player.position.z, player.position.y);
    if (player.position.y <= floorY) {
      player.position.y = floorY;
      velY = 0;
      onGround = true;
    }

    // Character Facing & Walk Animation
    if (len > 0.08) {
      player.rotation.y = Math.atan2(dx, dz);
      walkCycle += dt * (isSprinting ? 14 : 9);
      legL.rotation.x = Math.sin(walkCycle) * 0.65;
      legR.rotation.x = -Math.sin(walkCycle) * 0.65;
    } else {
      legL.rotation.x *= 0.85;
      legR.rotation.x *= 0.85;
    }

    // Camera Follow
    if (camMode === 0) {
      const camDist = 9.5;
      const targetPos = new THREE.Vector3(
        player.position.x + Math.sin(yaw) * camDist * Math.cos(pitch),
        player.position.y + 4.8 - Math.sin(pitch) * camDist,
        player.position.z + Math.cos(yaw) * camDist * Math.cos(pitch)
      );
      camera.position.lerp(targetPos, Math.min(1, dt * 10));
      camera.lookAt(player.position.x, player.position.y + 3.4, player.position.z);
    } else {
      camera.position.set(player.position.x, player.position.y + 4.1, player.position.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;
    }
  }

  // Update Zone Indicator
  const px = player.position.x, py = player.position.y, pz = player.position.z;
  if (px < -20) zoneLabel.textContent = 'River Bridge';
  else if (pz > 20) zoneLabel.textContent = 'Front Road';
  else if (py > 19.5) zoneLabel.textContent = 'Terrace';
  else if (py > 9.5) zoneLabel.textContent = pz > 16 ? 'Balcony' : 'First Floor';
  else zoneLabel.textContent = pz > 13 ? 'Verandah' : (pz > 2 ? 'Living Hall' : 'Ground Floor');

  // Collect Diyas
  diyas.forEach(d => {
    if (d.collected) return;
    d.mesh.position.y = d.baseY + Math.sin(t * 3 + d.baseY) * 0.25;
    d.mesh.rotation.y += dt * 1.8;
    if (player.position.distanceTo(d.mesh.position) < 3.0) {
      d.collected = true;
      d.mesh.visible = false;
      collectedCount++;
      diyaCountEl.textContent = `${collectedCount} / 10 Diyas`;
      showToast(collectedCount === 10 ? 'All 10 Diyas Found! Housewarming Fireworks!' : `Found Diya ${collectedCount}/10!`);
    }
  });

  // Fireworks Finale when all 10 Diyas are collected
  if (collectedCount === 10) {
    fwTimer -= dt;
    if (fwTimer <= 0) {
      spawnFirework((Math.random() - 0.5) * 40, 28 + Math.random() * 14, (Math.random() - 0.5) * 40);
      fwTimer = 0.65;
    }
  }

  for (let i = fireworks.length - 1; i >= 0; i--) {
    const fw = fireworks[i];
    fw.life -= dt;
    const p = fw.pts.geometry.attributes.position;
    for (let j = 0; j < fw.vels.length; j++) {
      fw.vels[j].y -= 9.8 * dt;
      p.setXYZ(j, p.getX(j) + fw.vels[j].x * dt, p.getY(j) + fw.vels[j].y * dt, p.getZ(j) + fw.vels[j].z * dt);
    }
    p.needsUpdate = true;
    fw.pts.material.opacity = Math.max(0, fw.life / 1.6);
    if (fw.life <= 0) { scene.remove(fw.pts); fireworks.splice(i, 1); }
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
