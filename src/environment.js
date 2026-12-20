import * as THREE from 'three';
import { MAT } from './materials.js';

export function buildEnvironment(scene) {
  const envGroup = new THREE.Group();
  scene.add(envGroup);

  // Clean landscaped ground plane
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(300, 300),
    new THREE.MeshStandardMaterial({ color: 0x8ea378, roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  envGroup.add(ground);

  // Front residential street (Z = 20 to 36)
  const road = new THREE.Mesh(new THREE.PlaneGeometry(180, 16), MAT.road);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.02, 28);
  road.receiveShadow = true;
  envGroup.add(road);

  // Sidewalk & curb
  const curb = new THREE.Mesh(new THREE.BoxGeometry(180, 0.3, 2.5), MAT.paver);
  curb.position.set(0, 0.15, 20.8);
  curb.receiveShadow = true;
  envGroup.add(curb);

  // Subtle architectural ghosted neighboring plots (gives authentic 12x40 row-plot scale)
  const ghostMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0, transparent: true, opacity: 0.28, roughness: 0.9
  });
  [-13.5, 13.5].forEach(x => {
    const neighbor = new THREE.Mesh(new THREE.BoxGeometry(12, 18, 36), ghostMat);
    neighbor.position.set(x, 9, -2);
    envGroup.add(neighbor);
  });

  // Minimalist landscaping trees along the street
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f6e3a, roughness: 0.8 });
  [[-10, 22], [10, 22], [-22, 22], [22, 22], [0, -25]].forEach(([tx, tz]) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 5.5, 10), trunkMat);
    trunk.position.y = 2.75; trunk.castShadow = true;
    tree.add(trunk);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 1), leafMat);
    crown.position.y = 6.5; crown.castShadow = true;
    tree.add(crown);
    tree.position.set(tx, 0, tz);
    envGroup.add(tree);
  });

  return envGroup;
}
