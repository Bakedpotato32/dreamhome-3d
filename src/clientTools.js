import * as THREE from 'three';
import { MAT } from './materials.js';

export const ELEVATION_THEMES = [
  { name: 'Warm Terracotta', ext: 0xffffff, accent: 0xb85d43, dark: 0x262b33, swatch: '#b85d43' },
  { name: 'Royal Ivory',     ext: 0xfef3c7, accent: 0x92400e, dark: 0x1e293b, swatch: '#d97706' },
  { name: 'Urban Slate',     ext: 0xe2e8f0, accent: 0x475569, dark: 0x0f172a, swatch: '#475569' },
  { name: 'Modern Sage',     ext: 0xf1f5f0, accent: 0x3f6212, dark: 0x1f2937, swatch: '#4d7c0f' }
];

export function applyElevationTheme(idx) {
  const t = ELEVATION_THEMES[idx];
  if (!t) return;
  MAT.wallExt.color.setHex(t.ext);
  MAT.wallAccent.color.setHex(t.accent);
  MAT.wallCharcoal.color.setHex(t.dark);
}

// Create Crisp 3D Floating Dimension Label Sprite
function makeLabelSprite(text) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 48, 12);
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(6.4, 1.6, 1);
  sp.renderOrder = 999;
  return sp;
}

// Build 3D Blueprint Dimension Lines around the 12' x 40' Plot
export function buildDimensionsOverlay(scene) {
  const dimGroup = new THREE.Group();
  const lineMat = new THREE.LineBasicMaterial({ color: 0xf59e0b });

  function addDim(p1, p2, labelText, labelOffset = [0, 0.8, 0]) {
    const pts = [new THREE.Vector3(...p1), new THREE.Vector3(...p2)];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    dimGroup.add(new THREE.Line(geo, lineMat));

    // End tick spheres
    const dotGeo = new THREE.SphereGeometry(0.18, 8, 8);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    [p1, p2].forEach(p => {
      const m = new THREE.Mesh(dotGeo, dotMat);
      m.position.set(...p);
      dimGroup.add(m);
    });

    const sp = makeLabelSprite(labelText);
    sp.position.set(
      (p1[0] + p2[0]) / 2 + labelOffset[0],
      (p1[1] + p2[1]) / 2 + labelOffset[1],
      (p1[2] + p2[2]) / 2 + labelOffset[2]
    );
    dimGroup.add(sp);
  }

  // Front Width: 12'-0"
  addDim([-6, 0.4, 22.5], [6, 0.4, 22.5], `12'-0" Width`, [0, 1.0, 0]);
  // Plot Depth: 40'-0"
  addDim([8.2, 0.4, -20], [8.2, 0.4, 20], `40'-0" Depth`, [2.5, 1.0, 0]);
  // Front Verandah Depth: 7'-0"
  addDim([-8.0, 0.4, 13], [-8.0, 0.4, 20], `7'-0" Verandah`, [-2.8, 1.0, 0]);
  // Total 2-Story Height: 21'-0" (Slab to Terrace)
  addDim([8.2, 0.4, 20], [8.2, 21.4, 20], `21'-0" G+1 Ht`, [3.2, 0, 0]);
  // Main Gate Opening: 4'-0"
  addDim([2.0, 5.8, 20.5], [5.8, 5.8, 20.5], `4'-0" Gate`, [0, 1.1, 0]);

  dimGroup.visible = false;
  scene.add(dimGroup);
  return dimGroup;
}
