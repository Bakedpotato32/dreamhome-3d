import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildEnvironment } from './environment.js';
import { buildHouseStructure } from './houseStructure.js';
import { buildHouseInteriors } from './houseInteriors.js';
import { PAINT_OPTIONS, setHousePaint, buildDimensionsOverlay } from './clientTools.js';
import { createInteractionSystem } from './interactions.js';
import { createExplorer } from './explorer.js';

let ecoMode = true;
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(1.0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcbe4f9);
scene.fog = new THREE.Fog(0xcbe4f9, 75, 210);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.4;

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.3, 350);
camera.position.set(24, 18, 44);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 12, 2);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
controls.minDistance = 6;
controls.maxDistance = 115;
controls.autoRotateSpeed = 0.85;
controls.update();

const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x9ca3af, 0.8);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.8);
sunLight.position.set(32, 52, 34);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 140;
const s = 38;
sunLight.shadow.camera.left = -s; sunLight.shadow.camera.right = s;
sunLight.shadow.camera.top = s; sunLight.shadow.camera.bottom = -s;
sunLight.shadow.bias = -0.0008;
scene.add(sunLight);

const toast = document.getElementById('toast');
let toastTimer;
function showToast(msg) {
  toast.textContent = msg; toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1900);
}

const env = buildEnvironment(scene);
const house = buildHouseStructure(scene);
buildHouseInteriors(house);
const dimOverlay = buildDimensionsOverlay(scene);
const interactions = createInteractionSystem(house, env, camera, renderer.domElement, showToast);
const explorer = createExplorer(scene, house, interactions, camera, renderer.domElement, showToast);

let timeIdx = 0;
const times = [
  { name: 'Day',    bg: new THREE.Color(0xcbe4f9), sunCol: new THREE.Color(0xfffbeb), sunInt: 1.80, hemi: 0.80, env: 0.40, pos: new THREE.Vector3(32, 52, 34),  led: 0.35 },
  { name: 'Sunset', bg: new THREE.Color(0xfdba74), sunCol: new THREE.Color(0xfb923c), sunInt: 2.05, hemi: 0.55, env: 0.30, pos: new THREE.Vector3(-44, 18, 28), led: 1.15 },
  { name: 'Night',  bg: new THREE.Color(0x0b1120), sunCol: new THREE.Color(0x64748b), sunInt: 0.30, hemi: 0.20, env: 0.12, pos: new THREE.Vector3(20, 40, -25), led: 2.00 }
];
let currentLedMult = 0.35;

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

let targetFirstY = 0, targetTerraceY = 0;
function setFloorMode(mode) {
  document.querySelectorAll('[data-floor]').forEach(b => b.classList.toggle('active', b.dataset.floor === mode));
  house.groundGroup.visible = true;
  house.firstGroup.visible = mode !== 'ground';
  house.terraceGroup.visible = mode === 'full' || mode === 'exploded';
  targetFirstY = mode === 'exploded' ? 7.5 : 0;
  targetTerraceY = mode === 'exploded' ? 15.0 : 0;
  if (mode === 'exploded') glideToPos(new THREE.Vector3(32, 30, 48), new THREE.Vector3(0, 18, 0));
}

// --- EXPLORE / SHOWCASE MODE TOGGLE ---
const bottomDock = document.getElementById('bottom-dock');
const studioPanel = document.getElementById('studio-panel');
const exploreBtn = document.getElementById('btn-explore');

function setExploreMode(on) {
  explorer.setActive(on);
  controls.enabled = !on;
  controls.autoRotate = false;
  document.getElementById('btn-drone').classList.remove('active');
  exploreBtn.classList.toggle('active', on);
  bottomDock.style.display = on ? 'none' : 'flex';
  if (on) {
    glide = null;
    setFloorMode('full');
    studioPanel.classList.remove('open');
    document.getElementById('btn-studio').classList.remove('active');
  } else {
    glideToPos(presets.hero.pos, presets.hero.tgt);
  }
}

exploreBtn.onclick = () => setExploreMode(!explorer.isActive());

// --- OTHER UI BINDINGS ---
document.getElementById('btn-perf').onclick = (e) => {
  ecoMode = !ecoMode;
  renderer.setPixelRatio(ecoMode ? 1.0 : Math.min(window.devicePixelRatio, 1.5));
  e.currentTarget.classList.toggle('active', ecoMode);
  document.getElementById('perf-text').textContent = ecoMode ? 'Eco' : 'High';
  showToast(ecoMode ? 'Eco Mode (Max FPS)' : 'High Sharpness Mode');
};

document.getElementById('btn-studio').onclick = (e) => {
  const open = studioPanel.classList.toggle('open');
  e.currentTarget.classList.toggle('active', open);
};

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  };
});

document.querySelectorAll('.swatch-row').forEach(row => {
  const part = row.dataset.part;
  PAINT_OPTIONS[part].forEach((opt, i) => {
    const sw = document.createElement('div');
    sw.className = `swatch ${i === 0 ? 'active' : ''}`;
    sw.style.background = opt.hex;
    sw.title = opt.name;
    sw.onclick = () => {
      row.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
      sw.classList.add('active');
      setHousePaint(part, opt.hex);
      showToast(`${opt.name} applied`);
    };
    row.appendChild(sw);
  });
});

document.querySelectorAll('#bottom-dock .pill-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('#bottom-dock .pill-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const p = presets[btn.dataset.cam];
    if (p) glideToPos(p.pos, p.tgt);
  };
});

document.querySelectorAll('[data-floor]').forEach(btn => {
  btn.onclick = () => {
    if (explorer.isActive()) setExploreMode(false);
    setFloorMode(btn.dataset.floor);
  };
});

document.querySelectorAll('[data-room]').forEach(btn => {
  btn.onclick = () => {
    const r = roomViews[btn.dataset.room];
    if (!r) return;
    if (explorer.isActive()) setExploreMode(false);
    setFloorMode(r.floor);
    glideToPos(r.pos, r.tgt);
    showToast(btn.textContent);
  };
});

document.getElementById('btn-dims').onclick = (e) => {
  dimOverlay.visible = !dimOverlay.visible;
  e.currentTarget.classList.toggle('active', dimOverlay.visible);
};

document.getElementById('btn-reset').onclick = () => {
  if (explorer.isActive()) setExploreMode(false);
  setFloorMode('full');
  glideToPos(presets.hero.pos, presets.hero.tgt);
};

document.getElementById('btn-doors').onclick = (e) => {
  const open = interactions.toggleAllDoors();
  e.currentTarget.classList.toggle('active', open);
};

document.getElementById('btn-fans').onclick = (e) => {
  const on = interactions.toggleFans();
  e.currentTarget.classList.toggle('active', on);
  e.currentTarget.textContent = on ? 'Fans ON' : 'Fans OFF';
};

document.getElementById('btn-drone').onclick = (e) => {
  if (explorer.isActive()) setExploreMode(false);
  controls.autoRotate = !controls.autoRotate;
  e.currentTarget.classList.toggle('active', controls.autoRotate);
};

document.getElementById('btn-time').onclick = () => {
  timeIdx = (timeIdx + 1) % times.length;
  const t = times[timeIdx];
  document.getElementById('time-text').textContent = t.name;
  showToast(`${t.name} Lighting`);
};

// --- MAIN 60 FPS LOOP ---
const clock = new THREE.Clock();
const fpsBadge = document.getElementById('fps-badge');
let frames = 0, lastFpsTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  frames++;
  if (now - lastFpsTime >= 600) {
    fpsBadge.textContent = `${Math.round((frames * 1000) / (now - lastFpsTime))} FPS`;
    frames = 0; lastFpsTime = now;
  }

  const targetTime = times[timeIdx];
  const lk = Math.min(1, dt * 3.5);
  scene.background.lerp(targetTime.bg, lk);
  scene.fog.color.lerp(targetTime.bg, lk);
  sunLight.color.lerp(targetTime.sunCol, lk);
  sunLight.position.lerp(targetTime.pos, lk);
  sunLight.intensity += (targetTime.sunInt - sunLight.intensity) * lk;
  hemiLight.intensity += (targetTime.hemi - hemiLight.intensity) * lk;
  scene.environmentIntensity += (targetTime.env - scene.environmentIntensity) * lk;
  currentLedMult += (targetTime.led - currentLedMult) * lk;
  house.smartLights.forEach(l => l.light.intensity = l.baseIntensity * currentLedMult);
  house.ledFixtures.forEach(m => m.visible = currentLedMult > 0.4);

  house.firstGroup.position.y += (targetFirstY - house.firstGroup.position.y) * Math.min(1, dt * 7);
  house.terraceGroup.position.y += (targetTerraceY - house.terraceGroup.position.y) * Math.min(1, dt * 7);

  interactions.update(dt, elapsed);

  if (explorer.isActive()) {
    explorer.update(dt, elapsed);
  } else {
    if (glide) {
      camera.position.lerp(glide.targetPos, Math.min(1, dt * 5.5));
      controls.target.lerp(glide.targetLook, Math.min(1, dt * 5.5));
      if (camera.position.distanceTo(glide.targetPos) < 0.25) glide = null;
    }
    controls.update();
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

requestAnimationFrame(animate);
