import * as THREE from 'three';

function makeTex(w, h, drawFn, rx = 1, ry = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const stuccoTex = makeTex(128, 128, (ctx, w, h) => {
  ctx.fillStyle = '#f5f0e8';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(60,45,30,0.05)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
}, 4, 4);

const teakTex = makeTex(128, 128, (ctx, w, h) => {
  ctx.fillStyle = '#7c4a26';
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = y % 9 === 0 ? 'rgba(40,18,5,0.28)' : 'rgba(180,120,65,0.10)';
    ctx.fillRect(0, y, w, 2);
  }
}, 2, 2);

const tileTex = makeTex(128, 128, (ctx, w, h) => {
  ctx.fillStyle = '#ece7df';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#cfc7ba';
  ctx.lineWidth = 2;
  for (let i = 0; i <= w; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
  }
}, 5, 12);

const roadTex = makeTex(128, 128, (ctx, w, h) => {
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, h / 2 - 2, 48, 4);
}, 10, 1);

const paverTex = makeTex(128, 128, (ctx, w, h) => {
  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#6b7280';
  ctx.lineWidth = 2;
  for (let y = 0; y < h; y += 16) {
    const offset = (y / 16) % 2 === 0 ? 0 : 16;
    for (let x = -16; x < w; x += 32) ctx.strokeRect(x + offset, y, 32, 16);
  }
}, 3, 2);

export const MAT = {
  wallExt: new THREE.MeshStandardMaterial({ map: stuccoTex, color: 0xffffff, roughness: 0.85, metalness: 0.02 }),
  wallAccent: new THREE.MeshStandardMaterial({ map: stuccoTex, color: 0xb85d43, roughness: 0.78 }),
  wallCharcoal: new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.65, metalness: 0.15 }),
  wallInt: new THREE.MeshStandardMaterial({ color: 0xf8f6f2, roughness: 0.9 }),
  woodTeak: new THREE.MeshStandardMaterial({ map: teakTex, roughness: 0.55, metalness: 0.05 }),
  floorTile: new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.25, metalness: 0.08 }),
  paver: new THREE.MeshStandardMaterial({ map: paverTex, roughness: 0.85 }),
  road: new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 }),
  granite: new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.2, metalness: 0.25 }),
  steelDark: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.75 }),
  steelBrushed: new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.85 }),
  // Fast reflective glass (MeshStandardMaterial instead of heavy MeshPhysicalMaterial)
  glass: new THREE.MeshStandardMaterial({
    color: 0xbae6fd, transparent: true, opacity: 0.36, roughness: 0.08, metalness: 0.35
  }),
  ledWarm: new THREE.MeshStandardMaterial({
    color: 0xfffbeb, emissive: 0xf59e0b, emissiveIntensity: 1.8, roughness: 0.2
  })
};
