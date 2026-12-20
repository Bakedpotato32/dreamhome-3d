import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildEnvironment } from './environment.js';
import { buildHouseStructure } from './houseStructure.js';
import { buildHouseInteriors } from './houseInteriors.js';
import { ELEVATION_THEMES, applyElevationTheme, buildDimensionsOverlay } from './clientTools.js';

// --- RENDERER & REALISTIC TONE MAPPING ---
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcbe4f9);
scene.fog = new THREE.Fog(0xcbe4f9, 75, 220);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

// --- CAMERA & SMOOTH TOUCH ORBIT CONTROLS ---
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.2, 400);
camera.position.set(24, 18, 44);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 12, 2);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
controls.minDistance = 6;
controls.maxDistance = 120;
controls.autoRotateSpeed = 0.85;
controls.update();

// --- LIGHTING ---
const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x9ca3af, 0.75);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
sunLight.position.set(32, 52, 34);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 160;
const s = 44;
sunLight.shadow.camera.left = -s; sunLight.shadow.camera.right = s;
sunLight.shadow.camera.top = s; sunLight.shadow.camera.bottom = -s;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// --- BUILD WORLD, HOUSE, INTERIORS & 3D DIMENSIONS ---
buildEnvironment(scene);
const house = buildHouseStructure(scene);
buildHouseInteriors(house);
const dimOverlay = buildDimensionsOverlay(scene);

function updateFacadeLights(multiplier) {
  house.facadeLights.forEach(f => {
    f.light.intensity = f.baseIntensity * multiplier;
    if (f.strip) f.strip.visible = multiplier > 0.2;
  });
}
updateFacadeLights(0.35);

// --- CAMERA PRESETS & ROOM FOCUS JUMPS ---
const presets = {
  hero:  { pos: new THREE.Vector3(24, 18, 44),   tgt: new THREE.Vector3(0, 12, 2) },
  front: { pos: new THREE.Vector3(0, 14, 48),    tgt: new THREE.Vector3(0, 12, 2) },
  drone: { pos: new THREE.Vector3(-34, 34, 38),  tgt: new THREE.Vector3(0, 10, -2) },
  rear:  { pos: new THREE.Vector3(-22, 20, -44), tgt: new THREE.Vector3(0, 11, -2) },
  top:   { pos: new THREE.Vector3(0, 62, 12),    tgt: new THREE.Vector3(0, 2, 0) }
};

const roomViews = {
  verandah: { floor: 'ground', pos: new THREE.Vector3(11, 14, 29),  tgt: new THREE.Vector3(-1, 3, 16) },
  hall:     { floor: 'ground', pos: new THREE.Vector3(10, 18, 17),  tgt: new THREE.Vector3(-1, 3, 7) },
  kitchen:  { floor: 'ground', pos: new THREE.Vector3(-10, 18, 6),  tgt: new THREE.Vector3(3, 3, -3) },
  master:   { floor: 'first',  pos: new THREE.Vector3(12, 27, -4),  tgt: new THREE.Vector3(-1, 14, -14) },
  balcony:  { floor: 'full',   pos: new THREE.Vector3(12, 18, 30),  tgt: new THREE.Vector3(0, 14, 18) },
  terrace:  { floor: 'full',   pos: new THREE.Vector3(-18, 34, 28), tgt: new THREE.Vector3(0, 23, 8) }
};

let glide = null;
function glideToPos(pos, tgt) {
  controls.autoRotate = false;
  document.getElementById('btn-drone').classList.remove('active');
  glide = { targetPos: pos.clone(), targetLook: tgt.clone() };
}
controls.addEventListener('start', () => { glide = null; });

// --- EXPLODED & FLOOR CUTAWAY STATE ---
let targetFirstY = 0;
let targetTerraceY = 0;

function setFloorMode(mode) {
  document.querySelectorAll('[data-floor]').forEach(b => b.classList.toggle('active', b.dataset.floor === mode));
  house.groundGroup.visible = true;
  if (mode === 'full') {
    house.firstGroup.visible = true;
    house.terraceGroup.visible = true;
    targetFirstY = 0; targetTerraceY = 0;
    showStatus('Full G+1 Residence');
  } else if (mode === 'exploded') {
    house.firstGroup.visible = true;
    house.terraceGroup.visible = true;
    targetFirstY = 7.5; targetTerraceY = 15.0;
    glideToPos(new THREE.Vector3(32, 30, 48), new THREE.Vector3(0, 18, 0));
    showStatus('Exploded Stack View');
  } else if (mode === 'first') {
    house.firstGroup.visible = true;
    house.terraceGroup.visible = false;
    targetFirstY = 0; targetTerraceY = 0;
    showStatus('First Floor Cutaway');
  } else if (mode === 'ground') {
    house.firstGroup.visible = false;
    house.terraceGroup.visible = false;
    targetFirstY = 0; targetTerraceY = 0;
    showStatus('Ground Floor Cutaway');
  }
}

// --- UI BINDINGS ---
const statusPill = document.getElementById('status-pill');
let pillTimer;
function showStatus(msg) {
  statusPill.textContent = msg;
  statusPill.classList.add('show');
  clearTimeout(pillTimer);
  pillTimer = setTimeout(() => statusPill.classList.remove('show'), 1900);
}

// Studio Drawer Toggle
const drawer = document.getElementById('studio-drawer');
document.getElementById('btn-studio').onclick = (e) => {
  const isOpen = drawer.classList.toggle('open');
  e.currentTarget.classList.toggle('active', isOpen);
};

// Bottom Camera Bar
document.querySelectorAll('#bottom-dock .btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('#bottom-dock .btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const p = presets[btn.dataset.cam];
    if (p) glideToPos(p.pos, p.tgt);
  };
});

// Floor Cutaway Buttons
document.querySelectorAll('[data-floor]').forEach(btn => {
  btn.onclick = () => setFloorMode(btn.dataset.floor);
});

// Room Focus Tour Buttons
document.querySelectorAll('[data-room]').forEach(btn => {
  btn.onclick = () => {
    const r = roomViews[btn.dataset.room];
    if (!r) return;
    setFloorMode(r.floor);
    glideToPos(r.pos, r.tgt);
    showStatus(`Focusing: ${btn.textContent}`);
  };
});

// 3D Dimensions Toggle
document.getElementById('btn-dims').onclick = (e) => {
  dimOverlay.visible = !dimOverlay.visible;
  e.currentTarget.classList.toggle('active', dimOverlay.visible);
  showStatus(dimOverlay.visible ? '3D Blueprint Dimensions ON' : 'Dimensions Hidden');
};

// Reset Camera
document.getElementById('btn-reset').onclick = () => {
  setFloorMode('full');
  glideToPos(presets.hero.pos, presets.hero.tgt);
};

// Drone Orbit
document.getElementById('btn-drone').onclick = (e) => {
  controls.autoRotate = !controls.autoRotate;
  e.currentTarget.classList.toggle('active', controls.autoRotate);
  showStatus(controls.autoRotate ? 'Cinematic Drone Orbit ON' : 'Manual Orbit');
};

// Elevation Theme Swatches
const swatchBox = document.getElementById('theme-swatches');
ELEVATION_THEMES.forEach((t, idx) => {
  const sw = document.createElement('div');
  sw.className = `swatch ${idx === 0 ? 'active' : ''}`;
  sw.style.background = t.swatch;
  sw.title = t.name;
  sw.onclick = () => {
    swatchBox.querySelectorAll('.swatch').forEach(el => el.classList.remove('active'));
    sw.classList.add('active');
    applyElevationTheme(idx);
    showStatus(`Palette: ${t.name}`);
  };
  swatchBox.appendChild(sw);
});

// Daylight / Golden Hour / Night Cycle
let timeIdx = 0;
const times = [
  { name: 'Daylight',    bg: 0xcbe4f9, sunCol: 0xfffbeb, sunInt: 1.85, hemi: 0.75, env: 0.45, pos: [32, 52, 34],  led: 0.35 },
  { name: 'Golden Hour', bg: 0xfdba74, sunCol: 0xfb923c, sunInt: 2.10, hemi: 0.50, env: 0.35, pos: [-44, 18, 28], led: 1.15 },
  { name: 'Night View',  bg: 0x0b1120, sunCol: 0x64748b, sunInt: 0.30, hemi: 0.18, env: 0.12, pos: [20, 40, -25], led: 2.10 }
];
document.getElementById('btn-time').onclick = (e) => {
  timeIdx = (timeIdx + 1) % times.length;
  const t = times[timeIdx];
  scene.background.setHex(t.bg);
  scene.fog.color.setHex(t.bg);
  sunLight.color.setHex(t.sunCol);
  sunLight.intensity = t.sunInt;
  sunLight.position.set(...t.pos);
  hemiLight.intensity = t.hemi;
  scene.environmentIntensity = t.env;
  updateFacadeLights(t.led);
  e.currentTarget.textContent = t.name;
  showStatus(t.name);
};

// --- RENDER LOOP ---
function animate() {
  requestAnimationFrame(animate);

  // Smooth Exploded Stack Animation
  house.firstGroup.position.y += (targetFirstY - house.firstGroup.position.y) * 0.1;
  house.terraceGroup.position.y += (targetTerraceY - house.terraceGroup.position.y) * 0.1;

  if (glide) {
    camera.position.lerp(glide.targetPos, 0.075);
    controls.target.lerp(glide.targetLook, 0.075);
    if (camera.position.distanceTo(glide.targetPos) < 0.25) glide = null;
  }
  controls.update();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
