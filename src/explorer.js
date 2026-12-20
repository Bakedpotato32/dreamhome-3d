import * as THREE from 'three';

export function createExplorer(scene, house, interactions, camera, domElement, showToast) {
  // --- BUILD GOOFY LOW-POLY CHARACTER (Zero heavy textures, 60 FPS) ---
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffcfa3, roughness: 0.7 });
  const hoodieMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.8 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.5 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 });
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.8 });

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Torso (Chunky Hoodie)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.45, 0.72), hoodieMat);
  torso.position.y = 2.05;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Oversized Goofy Bobble Head
  const headGroup = new THREE.Group();
  headGroup.position.y = 3.35;
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.12, 1.12), skinMat);
  head.castShadow = true;
  headGroup.add(head);
  // Cool Shades
  const shades = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.3, 0.2), shadeMat);
  shades.position.set(0, 0.08, 0.54);
  headGroup.add(shades);
  // Backwards Baseball Cap
  const capTop = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.36, 1.18), capMat);
  capTop.position.set(0, 0.62, 0);
  headGroup.add(capTop);
  const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.58), capMat);
  capBrim.position.set(0, 0.48, -0.78);
  headGroup.add(capBrim);
  bodyPivot.add(headGroup);

  // Arms (Pivoted at shoulders)
  function makeArm(x) {
    const p = new THREE.Group();
    p.position.set(x, 2.65, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.2, 0.36), hoodieMat);
    arm.position.y = -0.5;
    p.add(arm);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.32), skinMat);
    hand.position.y = -1.18;
    p.add(hand);
    bodyPivot.add(p);
    return p;
  }
  const armL = makeArm(-0.8);
  const armR = makeArm(0.8);

  // Legs (Pivoted at hips)
  function makeLeg(x) {
    const p = new THREE.Group();
    p.position.set(x, 1.32, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.1, 0.44), pantsMat);
    leg.position.y = -0.55;
    p.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.68), shoeMat);
    shoe.position.set(0, -1.18, 0.12);
    p.add(shoe);
    bodyPivot.add(p);
    return p;
  }
  const legL = makeLeg(-0.3);
  const legR = makeLeg(0.3);

  // --- STATE ---
  let active = false;
  let yaw = 0, pitch = -0.22;
  let velY = 0, onGround = true;
  let activeFlight = 0; // 0: GF <-> 1F, 1: 1F <-> Terrace
  let walkCycle = 0;
  let danceTimer = 0;

  const joy = { x: 0, y: 0 };
  const keys = {};
  const camTargetPos = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();

  // --- MULTI-TOUCH JOYSTICK & RIGHT-SIDE LOOK ---
  const joyZone = document.getElementById('joy-zone');
  const joyKnob = document.getElementById('joy-knob');
  let joyId = null;

  function setJoy(cx, cy) {
    const r = joyZone.getBoundingClientRect();
    let dx = cx - (r.left + r.width / 2);
    let dy = cy - (r.top + r.height / 2);
    const maxR = 38;
    const d = Math.hypot(dx, dy);
    if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    joy.x = dx / maxR;
    joy.y = dy / maxR;
  }

  joyZone.addEventListener('touchstart', e => {
    if (!active) return;
    e.preventDefault();
    joyId = e.changedTouches[0].identifier;
    setJoy(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
  }, { passive: false });

  window.addEventListener('touchmove', e => {
    if (!active) return;
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) setJoy(t.clientX, t.clientY);
    }
  }, { passive: true });

  window.addEventListener('touchend', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) {
        joyId = null; joy.x = 0; joy.y = 0;
        joyKnob.style.transform = 'translate(0px, 0px)';
      }
    }
  });

  // Right-side swipe to orbit character camera
  let lookId = null, lastX = 0, lastY = 0;
  domElement.addEventListener('touchstart', e => {
    if (!active) return;
    for (const t of e.changedTouches) {
      if (t.clientX > window.innerWidth * 0.35 && lookId === null) {
        lookId = t.identifier; lastX = t.clientX; lastY = t.clientY;
      }
    }
  }, { passive: true });

  domElement.addEventListener('touchmove', e => {
    if (!active) return;
    for (const t of e.changedTouches) {
      if (t.identifier === lookId) {
        yaw -= (t.clientX - lastX) * 0.0065;
        pitch = Math.max(-0.95, Math.min(0.45, pitch - (t.clientY - lastY) * 0.005));
        lastX = t.clientX; lastY = t.clientY;
      }
    }
  }, { passive: true });

  domElement.addEventListener('touchend', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === lookId) lookId = null;
    }
  });

  // Keyboard fallback
  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (active && e.code === 'Space') jump();
    if (active && e.code === 'KeyE') interactNearest();
    if (active && e.code === 'KeyF') triggerDance();
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; });

  // --- ACTIONS ---
  function jump() {
    if (!onGround) return;
    velY = 14.5;
    onGround = false;
    danceTimer = 0;
  }

  function triggerDance() {
    danceTimer = 3.2;
    showToast('Boogie Mode!');
  }

  function interactNearest() {
    let bestId = null, bestDist = 7.5;
    for (const id in house.interactables) {
      const it = house.interactables[id];
      if (!it.pos) continue;
      const d = root.position.distanceTo(it.pos);
      if (d < bestDist) { bestDist = d; bestId = id; }
    }
    if (bestId) interactions.trigger(bestId);
    else showToast('Walk closer to Gate, Door, TV or Scooter');
  }

  document.getElementById('btn-jump').onclick = jump;
  document.getElementById('btn-dance').onclick = triggerDance;
  document.getElementById('btn-use').onclick = interactNearest;

  // --- COLLISION & STACKED STAIRCASE PHYSICS ---
  function getFloorY(x, z, currY) {
    // Inside 12' x 40' house footprint
    if (x > -5.9 && x < 5.9 && z > -19.8 && z < 20.6) {
      const inStairs = x > 2.2 && x < 5.6 && z >= 2.1 && z <= 11.7;
      if (!inStairs) {
        if (currY >= 19.5) activeFlight = 1;
        else if (currY >= 9.5) activeFlight = z > 7.0 ? 1 : 0;
        else activeFlight = 0;
      }
      if (inStairs) {
        const t = THREE.MathUtils.clamp((11.4 - z) / 9.0, 0, 1);
        return activeFlight === 0 ? (0.78 + t * 10.38) : (11.16 + t * 10.22);
      }
      if (currY >= 19.5) return 21.35;
      if (currY >= 9.5) return 11.16;
      return 0.78;
    }
    return 0.05;
  }

  function blockedByWall(nx, ny, nz) {
    // Keep inside neighborhood
    if (nx < -36 || nx > 36 || nz < -28 || nz > 34) return true;
    const r = 0.65;
    // Left & right outer house walls (Z: -19.8..13.0 on GF, -19.8..20.5 on 1F/Terrace)
    const wallFrontZ = ny < 9.5 ? 13.0 : 20.5;
    if (nz > -19.9 && nz < wallFrontZ) {
      if (Math.abs(nx - (-5.7)) < r || Math.abs(nx - 5.7) < r) return true;
    }
    // Rear wall
    if (nx > -6.0 && nx < 6.0 && Math.abs(nz - (-19.7)) < r) return true;
    // Front boundary wall (left of 4' gate)
    if (ny < 5.5 && nx > -6.0 && nx < 1.9 && Math.abs(nz - 19.7) < r) return true;
    // Front hall wall (leaving 3.5' doorway open at X: 1.2..4.4)
    if (ny < 9.5 && Math.abs(nz - 13.0) < r && nx > -6.0 && nx < 6.0) {
      if (nx < 1.2 || nx > 4.4) return true;
    }
    // Balcony front railing on 1F & Terrace parapet
    if (ny >= 9.5 && nx > -6.0 && nx < 6.0 && Math.abs(nz - 20.55) < r) return true;
    return false;
  }

  // --- MODE SWITCH ---
  function setActive(state) {
    active = state;
    root.visible = state;
    document.getElementById('explore-hud').style.display = state ? 'block' : 'none';
    if (state) {
      root.position.set(3.8, 0.1, 24.5); // Spawn right outside the 4' Main Gate
      yaw = 0; pitch = -0.2; velY = 0; onGround = true; danceTimer = 0;
      showToast('Explore Mode! Tap USE near Gate or Doors');
    }
  }

  // --- 60 FPS UPDATE ---
  function update(dt, elapsed) {
    if (!active) return;

    let mx = joy.x + (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
    let mz = joy.y + (keys['KeyS'] ? 1 : 0) - (keys['KeyW'] ? 1 : 0);
    const mag = Math.hypot(mx, mz);
    if (mag > 1) { mx /= mag; mz /= mag; }

    const speed = 11.5 * dt;
    const sinY = Math.sin(yaw), cosY = Math.cos(yaw);
    const dx = (mx * cosY + mz * sinY) * speed;
    const dz = (-mx * sinY + mz * cosY) * speed;

    if (!blockedByWall(root.position.x + dx, root.position.y, root.position.z)) root.position.x += dx;
    if (!blockedByWall(root.position.x, root.position.y, root.position.z + dz)) root.position.z += dz;

    // Gravity & Floor Snap
    velY -= 38 * dt;
    root.position.y += velY * dt;
    const fy = getFloorY(root.position.x, root.position.z, root.position.y);
    if (root.position.y <= fy) {
      root.position.y = fy;
      velY = 0;
      onGround = true;
    }

    // Auto-open gate/mainDoor gently if player walks right up to them
    ['gate', 'mainDoor', 'balconyDoor'].forEach(k => {
      const it = house.interactables[k];
      if (it && !it.open && root.position.distanceTo(it.pos) < 3.4) {
        interactions.trigger(k);
      }
    });

    // --- FUNNY CHARACTER ANIMATIONS ---
    if (mag > 0.08) {
      danceTimer = 0;
      const targetRot = Math.atan2(dx, dz);
      let diff = targetRot - root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      root.rotation.y += diff * Math.min(1, dt * 12);
    }

    if (!onGround) {
      // Goofy flailing jump!
      armL.rotation.x = -2.7; armR.rotation.x = -2.7;
      armL.rotation.z = -0.35; armR.rotation.z = 0.35;
      legL.rotation.x = Math.sin(elapsed * 22) * 0.7;
      legR.rotation.x = -Math.sin(elapsed * 22) * 0.7;
      bodyPivot.position.y = 0;
    } else if (danceTimer > 0) {
      // Funny Bhangra / Disco Dance!
      danceTimer = Math.max(0, danceTimer - dt);
      bodyPivot.position.y = Math.abs(Math.sin(elapsed * 12)) * 0.45;
      bodyPivot.rotation.z = Math.sin(elapsed * 10) * 0.16;
      root.rotation.y += dt * 4.5;
      armL.rotation.x = -2.4 + Math.sin(elapsed * 14) * 0.6;
      armR.rotation.x = -2.4 - Math.sin(elapsed * 14) * 0.6;
      armL.rotation.z = -0.5; armR.rotation.z = 0.5;
      headGroup.rotation.z = -Math.sin(elapsed * 10) * 0.25;
      legL.rotation.x = Math.sin(elapsed * 12) * 0.45;
      legR.rotation.x = -Math.sin(elapsed * 12) * 0.45;
    } else if (mag > 0.08) {
      // Bouncy Waddle Walk
      walkCycle += dt * 12;
      bodyPivot.position.y = Math.abs(Math.sin(walkCycle)) * 0.24;
      bodyPivot.rotation.z = Math.sin(walkCycle) * 0.09;
      headGroup.rotation.z = -Math.sin(walkCycle) * 0.1;
      legL.rotation.x = Math.sin(walkCycle) * 0.75;
      legR.rotation.x = -Math.sin(walkCycle) * 0.75;
      armL.rotation.x = -Math.sin(walkCycle) * 0.75;
      armR.rotation.x = Math.sin(walkCycle) * 0.75;
      armL.rotation.z = 0; armR.rotation.z = 0;
    } else {
      // Idle Bobble Breathing
      bodyPivot.position.y = Math.sin(elapsed * 3) * 0.05;
      bodyPivot.rotation.z *= 0.85;
      headGroup.rotation.z = Math.sin(elapsed * 1.8) * 0.05;
      legL.rotation.x *= 0.82; legR.rotation.x *= 0.82;
      armL.rotation.x *= 0.82; armR.rotation.x *= 0.82;
      armL.rotation.z *= 0.82; armR.rotation.z *= 0.82;
    }

    // Smooth 3rd-Person Chase Camera
    const dist = 9.2;
    camTargetPos.set(
      root.position.x + Math.sin(yaw) * dist * Math.cos(pitch),
      Math.max(1.4, root.position.y + 4.4 - Math.sin(pitch) * dist),
      root.position.z + Math.cos(yaw) * dist * Math.cos(pitch)
    );
    camera.position.lerp(camTargetPos, Math.min(1, dt * 10));
    lookTarget.set(root.position.x, root.position.y + 3.0, root.position.z);
    camera.lookAt(lookTarget);
  }

  return { setActive, update, isActive: () => active };
}
