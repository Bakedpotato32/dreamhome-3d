import * as THREE from 'three';
import { MAT } from './materials.js';

export const PAINT_OPTIONS = {
  wallExt: [
    { name: 'Pure Cream', hex: '#ffffff' },
    { name: 'Warm Ivory', hex: '#fef3c7' },
    { name: 'Cool Mist',  hex: '#e2e8f0' },
    { name: 'Soft Sage',  hex: '#dcfce7' },
    { name: 'Sky Tint',   hex: '#e0f2fe' },
    { name: 'Blush Sand', hex: '#ffe4e6' }
  ],
  wallAccent: [
    { name: 'Terracotta', hex: '#b85d43' },
    { name: 'Emerald',    hex: '#059669' },
    { name: 'Royal Blue', hex: '#0284c7' },
    { name: 'Crimson',    hex: '#e11d48' },
    { name: 'Golden Oak', hex: '#d97706' },
    { name: 'Slate',      hex: '#475569' }
  ],
  wallCharcoal: [
    { name: 'Charcoal',   hex: '#262b33' },
    { name: 'Midnight',   hex: '#0f172a' },
    { name: 'Espresso',   hex: '#451a03' },
    { name: 'Graphite',   hex: '#475569' }
  ],
  wallInt: [
    { name: 'Pearl White', hex: '#f8f6f2' },
    { name: 'Warm Cream',  hex: '#fef9c3' },
    { name: 'Mint Frost',  hex: '#ecfdf5' },
    { name: 'Ice Blue',    hex: '#f0f9ff' }
  ]
};

export function setHousePaint(part, hex) {
  if (MAT[part]) MAT[part].color.set(hex);
}

function makeLabelSprite(text) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath(); ctx.roundRect(8, 8, 240, 48, 12); ctx.fill();
  ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#0f172a'; ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sp.scale.set(6.2, 1.55, 1); sp.renderOrder = 999;
  return sp;
}

export function buildDimensionsOverlay(scene) {
  const dimGroup = new THREE.Group();
  const lineMat = new THREE.LineBasicMaterial({ color: 0x0ea5e9 });
  function addDim(p1, p2, text, off = [0, 0.8, 0]) {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...p1), new THREE.Vector3(...p2)]);
    dimGroup.add(new THREE.Line(geo, lineMat));
    const sp = makeLabelSprite(text);
    sp.position.set((p1[0] + p2[0]) / 2 + off[0], (p1[1] + p2[1]) / 2 + off[1], (p1[2] + p2[2]) / 2 + off[2]);
    dimGroup.add(sp);
  }
  addDim([-6, 0.4, 22.5], [6, 0.4, 22.5], `12'-0" Width`, [0, 1.0, 0]);
  addDim([8.2, 0.4, -20], [8.2, 0.4, 20], `40'-0" Depth`, [2.5, 1.0, 0]);
  addDim([-8.0, 0.4, 13], [-8.0, 0.4, 20], `7'-0" Verandah`, [-2.8, 1.0, 0]);
  addDim([8.2, 0.4, 20], [8.2, 21.4, 20], `21'-0" G+1 Ht`, [3.2, 0, 0]);
  addDim([2.0, 5.8, 20.5], [5.8, 5.8, 20.5], `4'-0" Gate`, [0, 1.1, 0]);
  dimGroup.visible = false;
  scene.add(dimGroup);
  return dimGroup;
}
