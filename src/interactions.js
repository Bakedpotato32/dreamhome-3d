import * as THREE from 'three';

let audioCtx = null;
function playTone(freq = 420, dur = 0.08, type = 'sine', vol = 0.08) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur);
  } catch (_) {}
}

export function createInteractionSystem(house, env, camera, domElement, showToast) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const { interactables, ceilingFans } = house;

  let fansOn = true;
  let fanSpeed = 6.5;
  let allDoorsOpen = false;

  // Trigger any interactable by ID (works for both tap AND Batch 7 character!)
  function trigger(id) {
    const item = interactables[id];
    if (!item) return;

    if (item.type === 'swing' || item.type === 'slideX') {
      item.open = !item.open;
      playTone(item.open ? 520 : 340, 0.09, 'triangle', 0.07);
      showToast(`${item.label}: ${item.open ? 'Opened' : 'Closed'}`);
    } else if (item.type === 'tv') {
      item.on = !item.on;
      playTone(item.on ? 680 : 280, 0.07, 'sine', 0.06);
      showToast(`Smart TV: ${item.on ? 'ON' : 'OFF'}`);
    } else if (item.type === 'scooter') {
      item.bounce = 1.0;
      // Classic Indian scooter double-beep!
      playTone(460, 0.11, 'sawtooth', 0.06);
      setTimeout(() => playTone(460, 0.13, 'sawtooth', 0.06), 140);
      showToast('Beep Beep! Scooter Ready');
    }
  }

  function toggleAllDoors() {
    allDoorsOpen = !allDoorsOpen;
    ['gate', 'mainDoor', 'balconyDoor'].forEach(k => {
      if (interactables[k]) interactables[k].open = allDoorsOpen;
    });
    playTone(allDoorsOpen ? 540 : 320, 0.1, 'triangle', 0.07);
    showToast(allDoorsOpen ? 'All Doors & Gate Opened' : 'All Doors Closed');
    return allDoorsOpen;
  }

  function toggleFans() {
    fansOn = !fansOn;
    playTone(fansOn ? 480 : 260, 0.07, 'sine', 0.05);
    showToast(fansOn ? 'Ceiling Fans ON' : 'Ceiling Fans OFF');
    return fansOn;
  }

  // Tap-to-Interact (ignores drags > 8px so OrbitControls never misfires)
  let downX = 0, downY = 0;
  domElement.addEventListener('pointerdown', e => {
    downX = e.clientX; downY = e.clientY;
  });
  domElement.addEventListener('pointerup', e => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) return;
    const rect = domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(house.houseRoot.children, true);
    for (const h of hits) {
      const id = h.object.userData.interactId;
      if (id) { trigger(id); break; }
    }
  });

  // 60 FPS Frame Update (Zero allocations per frame)
  const tvColor = new THREE.Color();
  function update(dt, elapsed) {
    // 1. Ceiling Fans Smooth Spin
    const targetSpeed = fansOn ? 6.5 : 0;
    fanSpeed += (targetSpeed - fanSpeed) * Math.min(1, dt * 3.5);
    if (fanSpeed > 0.02) {
      for (let i = 0; i < ceilingFans.length; i++) ceilingFans[i].rotation.y += fanSpeed * dt;
    }

    // 2. Gentle Tree Breeze Sway
    for (let i = 0; i < env.trees.length; i++) {
      const tr = env.trees[i];
      tr.crown.rotation.z = Math.sin(elapsed * 1.4 + tr.phase) * 0.035;
      tr.crown.rotation.x = Math.cos(elapsed * 1.1 + tr.phase) * 0.025;
    }

    // 3. Doors, Gate & Sliding Balcony Door
    const lerpK = Math.min(1, dt * 7.5);
    for (const key in interactables) {
      const it = interactables[key];
      if (it.type === 'swing') {
        const target = it.open ? it.openRot : it.closedRot;
        it.obj.rotation.y += (target - it.obj.rotation.y) * lerpK;
      } else if (it.type === 'slideX') {
        const target = it.open ? it.openX : it.closedX;
        it.obj.position.x += (target - it.obj.position.x) * lerpK;
      } else if (it.type === 'tv') {
        if (it.on) {
          tvColor.setHSL((elapsed * 0.12) % 1, 0.75, 0.55);
          it.mat.emissive.copy(tvColor);
          it.mat.emissiveIntensity = 1.1 + Math.sin(elapsed * 4.5) * 0.25;
        } else {
          it.mat.emissiveIntensity = 0;
        }
      } else if (it.type === 'scooter') {
        if (it.bounce > 0.005) {
          it.bounce = Math.max(0, it.bounce - dt * 2.4);
          it.obj.position.y = it.baseY + Math.sin(it.bounce * Math.PI * 3) * 0.22 * it.bounce;
          it.lampMat.emissiveIntensity = 0.2 + it.bounce * 3.5;
        } else {
          it.obj.position.y = it.baseY;
          it.lampMat.emissiveIntensity = 0.2;
        }
      }
    }
  }

  return { trigger, toggleAllDoors, toggleFans, update };
}
