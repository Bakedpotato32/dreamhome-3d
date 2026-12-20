import * as THREE from 'three';
import { MAT } from './materials.js';

export function buildHouseStructure(scene) {
  const houseRoot = new THREE.Group();
  const groundGroup = new THREE.Group();
  const firstGroup = new THREE.Group();
  const terraceGroup = new THREE.Group();
  const facadeLights = [];

  houseRoot.add(groundGroup, firstGroup, terraceGroup);
  scene.add(houseRoot);

  // Helper: Add Box
  function box(w, h, l, x, y, z, mat, parent, cast = true, receive = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = receive;
    parent.add(m);
    return m;
  }

  // Helper: Recessed Architectural Window with Aluminum Frame & Glass
  function addWindow(w, h, x, y, z, parent, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const f = 0.22;
    // Outer frame
    box(w, f, 0.55, 0, h / 2 - f / 2, 0, MAT.steelDark, g);
    box(w, f, 0.55, 0, -h / 2 + f / 2, 0, MAT.steelDark, g);
    box(f, h, 0.55, -w / 2 + f / 2, 0, 0, MAT.steelDark, g);
    box(f, h, 0.55, w / 2 - f / 2, 0, 0, MAT.steelDark, g);
    // Center mullion
    box(0.14, h - f * 2, 0.35, 0, 0, 0, MAT.steelDark, g);
    // Tinted glass pane
    box(w - f * 2, h - f * 2, 0.08, 0, 0, 0, MAT.glass, g, false, false);
    // Window sill / granite ledge
    box(w + 0.3, 0.16, 0.72, 0, -h / 2 - 0.05, 0.08, MAT.granite, g);
    parent.add(g);
  }

  // Helper: Architectural Warm LED Sconce / Cove Light
  function addGlowLight(x, y, z, parent, intensity = 14, dist = 16, hasStrip = false, stripW = 1.2) {
    const pt = new THREE.PointLight(0xffcf77, intensity, dist, 1.7);
    pt.position.set(x, y, z);
    parent.add(pt);
    let strip = null;
    if (hasStrip) {
      strip = box(stripW, 0.12, 0.18, x, y + 0.15, z, MAT.ledWarm, parent, false, false);
    }
    facadeLights.push({ light: pt, baseIntensity: intensity, strip });
  }

  // =========================================================================
  // 1. GROUND FLOOR (Y: 0.0 -> 10.6) | Plot: X[-6..6], Z[-20..20]
  // =========================================================================
  // Raised Plinth + Driveway Ramp
  box(12.4, 0.7, 40.4, 0, 0.35, 0, MAT.wallCharcoal, groundGroup);
  box(11.8, 0.12, 32.8, 0, 0.72, -3.4, MAT.floorTile, groundGroup, false, true); // Interior floor
  box(11.8, 0.12, 7.2, 0, 0.72, 16.4, MAT.paver, groundGroup, false, true);      // 7' Verandah parking

  // Concrete ramp from road to 4' gate
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.4, 2.2), MAT.paver);
  ramp.position.set(3.8, 0.3, 20.6);
  ramp.rotation.x = 0.22;
  ramp.receiveShadow = true;
  groundGroup.add(ramp);

  // Front Boundary Wall (Left side X: -6 to +1.8, Z: 19.7) + Pillars + 4' CNC Metal Gate
  box(7.8, 4.6, 0.55, -2.1, 3.0, 19.7, MAT.wallExt, groundGroup);
  box(7.9, 0.25, 0.72, -2.1, 5.35, 19.7, MAT.granite, groundGroup); // Coping
  // Decorative horizontal wood slats on boundary wall
  for (let i = 0; i < 3; i++) {
    box(6.4, 0.18, 0.12, -2.1, 3.4 + i * 0.55, 20.0, MAT.woodTeak, groundGroup);
  }
  // Gate Pillars
  box(0.85, 5.8, 0.9, 1.8, 3.6, 19.7, MAT.wallCharcoal, groundGroup);
  box(0.85, 5.8, 0.9, 5.75, 3.6, 19.7, MAT.wallCharcoal, groundGroup);
  // Gate Pillar Lamps
  box(0.45, 0.55, 0.45, 1.8, 6.75, 19.7, MAT.ledWarm, groundGroup, false, false);
  box(0.45, 0.55, 0.45, 5.75, 6.75, 19.7, MAT.ledWarm, groundGroup, false, false);
  addGlowLight(1.8, 6.8, 20.2, groundGroup, 10, 12);
  addGlowLight(5.75, 6.8, 20.2, groundGroup, 10, 12);

  // 4' Modern Slatted Steel Main Gate (X: 2.2 to 5.35)
  box(3.15, 0.22, 0.18, 3.78, 5.1, 19.7, MAT.steelDark, groundGroup);
  box(3.15, 0.22, 0.18, 3.78, 1.0, 19.7, MAT.steelDark, groundGroup);
  box(0.18, 4.3, 0.18, 2.28, 3.05, 19.7, MAT.steelDark, groundGroup);
  box(0.18, 4.3, 0.18, 5.28, 3.05, 19.7, MAT.steelDark, groundGroup);
  for (let gx = 2.6; gx <= 5.0; gx += 0.4) {
    box(0.14, 4.0, 0.1, gx, 3.05, 19.7, MAT.woodTeak, groundGroup);
  }

  // Ground Floor Outer Side & Rear Walls (9" thick = 0.65 ft, Height 10 ft)
  box(0.6, 10.0, 33.2, -5.7, 5.7, -3.4, MAT.wallExt, groundGroup);
  box(0.6, 10.0, 33.2, 5.7, 5.7, -3.4, MAT.wallExt, groundGroup);
  // Rear Wall (Z = -19.7) with Rear Bedroom Window
  box(3.8, 10.0, 0.6, -4.1, 5.7, -19.7, MAT.wallExt, groundGroup);
  box(3.8, 10.0, 0.6, 4.1, 5.7, -19.7, MAT.wallExt, groundGroup);
  box(4.4, 3.2, 0.6, 0, 2.3, -19.7, MAT.wallExt, groundGroup);
  box(4.4, 2.3, 0.6, 0, 9.55, -19.7, MAT.wallExt, groundGroup);
  addWindow(4.4, 4.5, 0, 6.15, -19.7, groundGroup);

  // Front Hall Elevation Wall (Z = 13.0) with Living Window + Teak Main Door
  box(1.3, 10.0, 0.6, -5.05, 5.7, 13.0, MAT.wallExt, groundGroup); // Left pier
  box(4.4, 3.2, 0.6, -2.2, 2.3, 13.0, MAT.wallExt, groundGroup);   // Below window
  box(4.4, 2.3, 0.6, -2.2, 9.55, 13.0, MAT.wallExt, groundGroup);  // Above window
  addWindow(4.4, 4.5, -2.2, 6.15, 13.0, groundGroup);              // Hall window
  box(1.2, 10.0, 0.6, 0.6, 5.7, 13.0, MAT.wallExt, groundGroup);   // Center pier
  box(3.4, 2.7, 0.6, 2.9, 9.35, 13.0, MAT.wallExt, groundGroup);   // Above main door
  box(1.4, 10.0, 0.6, 5.0, 5.7, 13.0, MAT.wallExt, groundGroup);   // Right pier

  // Teak Main Entrance Door (X = 2.9, Z = 13.0)
  box(3.3, 7.2, 0.28, 2.9, 4.35, 13.0, MAT.woodTeak, groundGroup);
  box(0.15, 3.5, 0.35, 1.65, 4.4, 13.1, MAT.steelBrushed, groundGroup); // Long modern handle
  // Verandah ceiling soffit lights
  addGlowLight(-2.2, 10.1, 16.0, groundGroup, 14, 16, true, 1.8);
  addGlowLight(2.9, 10.1, 16.0, groundGroup, 14, 16, true, 1.8);

  // Ground Floor Interior Partitions (4.5" thick = 0.38 ft)
  // Hall -> Kitchen/Dining Wall (Z = 2.0) with 4' open archway
  box(3.8, 10.0, 0.38, -3.5, 5.7, 2.0, MAT.wallInt, groundGroup);
  box(3.2, 10.0, 0.38, 3.8, 5.7, 2.0, MAT.wallInt, groundGroup);
  box(4.0, 2.2, 0.38, 0.3, 9.6, 2.0, MAT.wallInt, groundGroup);

  // Common Toilet/Bath Walls (Left-middle: X[-5.4..-1.4], Z[-5.5..0.5])
  box(4.0, 10.0, 0.38, -3.4, 5.7, 0.5, MAT.wallInt, groundGroup);
  box(4.0, 10.0, 0.38, -3.4, 5.7, -5.5, MAT.wallInt, groundGroup);
  box(0.38, 10.0, 3.2, -1.4, 5.7, -1.1, MAT.wallInt, groundGroup);
  box(0.38, 2.8, 2.8, -1.4, 9.3, -4.1, MAT.wallInt, groundGroup); // Toilet doorway

  // OTS (Open-To-Sky) Shaft Walls (Right-middle: X[2.4..5.4], Z[-8.5..-5.5])
  box(3.0, 10.0, 0.38, 3.9, 5.7, -5.5, MAT.wallInt, groundGroup);
  box(0.38, 10.0, 3.0, 2.4, 5.7, -7.0, MAT.wallInt, groundGroup);

  // Rear Bedroom Wall (Z = -8.5) with doorway
  box(4.6, 10.0, 0.38, -3.1, 5.7, -8.5, MAT.wallInt, groundGroup);
  box(3.2, 10.0, 0.38, 3.8, 5.7, -8.5, MAT.wallInt, groundGroup);
  box(3.2, 2.7, 0.38, 0.7, 9.35, -8.5, MAT.wallInt, groundGroup);

  // =========================================================================
  // 2. FIRST FLOOR (Y: 10.6 -> 20.8) + MODERN INDIAN FACADE
  // =========================================================================
  // First Floor Slab (with cutouts for Stairwell X[2.3..5.5] Z[2..12] & OTS X[2.4..5.4] Z[-8.5..-5.5])
  box(12.2, 0.5, 11.4, 0, 10.85, -14.2, MAT.wallExt, firstGroup);  // Rear Master Bed slab
  box(8.1, 0.5, 21.0, -2.05, 10.85, 2.0, MAT.wallExt, firstGroup); // Left side slab
  box(3.8, 0.5, 7.5, 4.0, 10.85, -1.75, MAT.wallExt, firstGroup);  // Kitchen-to-OTS bridge slab
  box(12.2, 0.5, 8.6, 0, 10.85, 16.5, MAT.wallExt, firstGroup);    // Front Bedroom + 3.5' Cantilevered Balcony (to Z=20.8)

  // Interior Vitrified Tile Overlay on 1st Floor
  box(11.6, 0.08, 11.0, 0, 11.12, -14.2, MAT.floorTile, firstGroup, false, true);
  box(7.8, 0.08, 20.6, -2.0, 11.12, 2.0, MAT.floorTile, firstGroup, false, true);
  box(11.6, 0.08, 8.2, 0, 11.12, 16.5, MAT.floorTile, firstGroup, false, true);

  // First Floor Outer Side & Rear Walls
  box(0.6, 9.8, 36.6, -5.7, 16.0, -1.7, MAT.wallExt, firstGroup);
  box(0.6, 9.8, 36.6, 5.7, 16.0, -1.7, MAT.wallExt, firstGroup);
  // Rear Master Bedroom Wall with Window
  box(3.8, 9.8, 0.6, -4.1, 16.0, -19.7, MAT.wallExt, firstGroup);
  box(3.8, 9.8, 0.6, 4.1, 16.0, -19.7, MAT.wallExt, firstGroup);
  box(4.4, 3.0, 0.6, 0, 12.6, -19.7, MAT.wallExt, firstGroup);
  box(4.4, 2.3, 0.6, 0, 19.75, -19.7, MAT.wallExt, firstGroup);
  addWindow(4.4, 4.5, 0, 16.35, -19.7, firstGroup);

  // First Floor Front Wall (Z = 16.6) with Sliding Glass Balcony Door + Window
  box(1.5, 9.8, 0.6, -4.95, 16.0, 16.6, MAT.wallAccent, firstGroup); // Terracotta accent pier
  box(5.2, 2.2, 0.6, -1.6, 19.8, 16.6, MAT.wallExt, firstGroup);     // Above sliding door
  addWindow(5.2, 7.6, -1.6, 14.9, 16.6, firstGroup);                 // Full-height sliding glass door
  box(1.5, 9.8, 0.6, 1.75, 16.0, 16.6, MAT.wallExt, firstGroup);
  box(3.5, 9.8, 0.6, 4.25, 16.0, 16.6, MAT.wallCharcoal, firstGroup); // Dark charcoal facade feature wall

  // Signature Modern Indian Facade: Vertical WPC Wooden Louvers (Right side of Front Elevation)
  for (let lx = 2.6; lx <= 5.5; lx += 0.42) {
    box(0.16, 9.5, 0.35, lx, 16.0, 17.05, MAT.woodTeak, firstGroup);
  }
  // Dramatic Box-Frame Projection around 1st Floor Balcony (The Modern 12x40 Look!)
  box(12.6, 0.65, 4.6, 0, 20.9, 18.6, MAT.wallCharcoal, firstGroup);  // Top cantilevered slab
  box(0.65, 10.4, 4.6, -6.0, 16.0, 18.6, MAT.wallCharcoal, firstGroup); // Left architectural fin
  box(0.65, 10.4, 4.6, 6.0, 16.0, 18.6, MAT.wallAccent, firstGroup);    // Right terracotta fin
  // Warm Wood Soffit under Balcony Ceiling + Recessed Spotlights
  box(11.4, 0.12, 4.2, 0, 20.52, 18.5, MAT.woodTeak, firstGroup, false, false);
  addGlowLight(-3.2, 20.3, 18.6, firstGroup, 16, 18, true, 1.6);
  addGlowLight(0.0, 20.3, 18.6, firstGroup, 16, 18, true, 1.6);
  addGlowLight(3.2, 20.3, 18.6, firstGroup, 16, 18, true, 1.6);

  // Toughened Glass Balcony Railing + Brushed Stainless Steel Handrail (Z = 20.55)
  box(11.4, 3.1, 0.14, 0, 12.75, 20.55, MAT.glass, firstGroup, false, false);
  box(11.6, 0.18, 0.26, 0, 14.35, 20.55, MAT.steelBrushed, firstGroup);
  for (let px = -5.4; px <= 5.4; px += 2.7) {
    box(0.16, 3.25, 0.22, px, 12.75, 20.55, MAT.steelDark, firstGroup);
  }

  // First Floor Interior Partitions
  box(4.6, 9.8, 0.38, -3.1, 16.0, -8.5, MAT.wallInt, firstGroup); // Rear Master Bed partition
  box(3.2, 9.8, 0.38, 3.8, 16.0, -8.5, MAT.wallInt, firstGroup);
  box(4.0, 9.8, 0.38, -3.4, 16.0, 0.5, MAT.wallInt, firstGroup);  // First Floor Bath
  box(4.0, 9.8, 0.38, -3.4, 16.0, -5.5, MAT.wallInt, firstGroup);
  box(0.38, 9.8, 3.2, -1.4, 16.0, -1.1, MAT.wallInt, firstGroup);
  box(3.0, 9.8, 0.38, 3.9, 16.0, -5.5, MAT.wallInt, firstGroup);  // OTS Shaft
  box(0.38, 9.8, 3.0, 2.4, 16.0, -7.0, MAT.wallInt, firstGroup);
  box(7.8, 9.8, 0.38, -1.8, 16.0, 6.2, MAT.wallInt, firstGroup);  // Front Bedroom 2 partition

  // =========================================================================
  // 3. TERRACE, MUMTY, PERGOLA, WATER TANK & SOLAR (Y: 20.8+)
  // =========================================================================
  // Main Roof Slab (with Stairwell & OTS cutouts)
  box(12.2, 0.5, 11.4, 0, 21.1, -14.2, MAT.wallExt, terraceGroup);
  box(8.1, 0.5, 21.0, -2.05, 21.1, 2.0, MAT.wallExt, terraceGroup);
  box(3.8, 0.5, 7.5, 4.0, 21.1, -1.75, MAT.wallExt, terraceGroup);
  box(12.2, 0.5, 8.6, 0, 21.1, 16.5, MAT.wallExt, terraceGroup);

  // Parapet Walls (3.4 ft high) with Granite Coping
  box(12.2, 3.4, 0.45, 0, 23.0, 20.55, MAT.wallExt, terraceGroup);
  box(12.2, 3.4, 0.45, 0, 23.0, -19.75, MAT.wallExt, terraceGroup);
  box(0.45, 3.4, 40.5, -5.85, 23.0, 0.4, MAT.wallExt, terraceGroup);
  box(0.45, 3.4, 40.5, 5.85, 23.0, 0.4, MAT.wallExt, terraceGroup);
  // Front Parapet Glass + Wood Detail Strip
  box(8.0, 0.9, 0.16, 0, 23.5, 20.78, MAT.woodTeak, terraceGroup);
  addGlowLight(0, 22.8, 21.0, terraceGroup, 14, 18, true, 6.0);

  // Modern Front Terrace Pergola (Sleek Steel Beams overhead!)
  box(0.45, 7.8, 0.45, -5.6, 25.0, 20.4, MAT.wallCharcoal, terraceGroup);
  box(0.45, 7.8, 0.45, 5.6, 25.0, 20.4, MAT.wallCharcoal, terraceGroup);
  box(11.8, 0.55, 0.55, 0, 28.9, 20.4, MAT.wallCharcoal, terraceGroup);
  for (let px = -4.8; px <= 4.8; px += 1.2) {
    box(0.22, 0.35, 5.2, px, 28.85, 18.0, MAT.woodTeak, terraceGroup);
  }

  // Staircase Mumty / Headroom (Over Stairwell: X[1.8..5.8], Z[2..12.5])
  box(4.2, 8.4, 0.5, 3.8, 25.5, 12.5, MAT.wallExt, terraceGroup);
  box(4.2, 8.4, 0.5, 3.8, 25.5, 2.0, MAT.wallExt, terraceGroup);
  box(0.5, 8.4, 10.8, 5.7, 25.5, 7.25, MAT.wallExt, terraceGroup);
  box(0.5, 8.4, 6.8, 1.9, 25.5, 5.4, MAT.wallExt, terraceGroup);
  box(0.5, 2.4, 3.6, 1.9, 28.5, 10.6, MAT.wallExt, terraceGroup); // Terrace exit doorway
  box(4.6, 0.55, 11.4, 3.8, 29.8, 7.25, MAT.wallCharcoal, terraceGroup); // Mumty roof overhang
  addWindow(2.4, 4.5, 3.8, 25.8, 12.5, terraceGroup); // Mumty front vertical window

  // OTS Safety Skylight Grill (X[2.4..5.4], Z[-8.5..-5.5])
  box(3.4, 1.2, 0.3, 3.9, 21.9, -5.5, MAT.wallCharcoal, terraceGroup);
  box(3.4, 1.2, 0.3, 3.9, 21.9, -8.5, MAT.wallCharcoal, terraceGroup);
  box(0.3, 1.2, 3.2, 2.35, 21.9, -7.0, MAT.wallCharcoal, terraceGroup);
  box(3.2, 0.12, 3.2, 3.9, 22.55, -7.0, MAT.glass, terraceGroup, false, false);

  // Elevated Black Overhead Water Tank (1000L Sintex Style) on Mumty Roof
  box(3.2, 1.4, 3.2, 3.8, 30.8, 4.8, MAT.wallCharcoal, terraceGroup);
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.55, 3.4, 20),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.2 })
  );
  tank.position.set(3.8, 33.2, 4.8);
  tank.castShadow = true;
  terraceGroup.add(tank);

  // Rooftop Solar Panel Array (Rear Terrace)
  const solarMat = new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.15, metalness: 0.75 });
  for (let i = 0; i < 3; i++) {
    const pGroup = new THREE.Group();
    pGroup.position.set(-2.2 + i * 2.6, 22.8, -14.5);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 4.2), solarMat);
    panel.rotation.x = 0.32;
    panel.castShadow = true;
    pGroup.add(panel);
    box(0.15, 1.5, 0.15, 0, -0.7, 0, MAT.steelBrushed, pGroup);
    terraceGroup.add(pGroup);
  }

  return { houseRoot, groundGroup, firstGroup, terraceGroup, facadeLights };
}
