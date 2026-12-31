import * as THREE from 'three';

export interface CityTextures {
  road: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  rynekPlaza: THREE.CanvasTexture;
  buildingFacades: THREE.CanvasTexture[];
  billboards: THREE.CanvasTexture[];
  contactShadow: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCityTextures(theme: 'european' | 'metropolis', maxAnisotropy: number): CityTextures {
  // 1. Road texture
  const [rc, rctx] = makeCanvas(512, 512);
  if (theme === 'european') {
    // Cobblestone street
    rctx.fillStyle = '#2b303a';
    rctx.fillRect(0, 0, 512, 512);
    const rows = 24;
    const cols = 16;
    const cw = 512 / cols;
    const ch = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : cw / 2;
      for (let c = -1; c <= cols; c++) {
        const shade = 44 + ((r * 17 + c * 31) % 24);
        const warm = (r + c) % 3 === 0 ? 6 : 0;
        rctx.fillStyle = `rgb(${shade + warm}, ${shade + 2}, ${shade + 10})`;
        rctx.fillRect(c * cw + offset + 1.5, r * ch + 1.5, cw - 3, ch - 3);
      }
    }
    // Subtle wet specular puddle sheen band
    const grad = rctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.25)');
    grad.addColorStop(0.5, 'rgba(148, 163, 184, 0.08)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.25)');
    rctx.fillStyle = grad;
    rctx.fillRect(0, 0, 512, 512);
  } else {
    // Asphalt road with crisp NY yellow double center lines
    rctx.fillStyle = '#1e2430';
    rctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      const x = (i * 73) % 512;
      const y = (i * 139) % 512;
      const s = 26 + (i % 18);
      rctx.fillStyle = `rgba(${s + 12}, ${s + 15}, ${s + 22}, 0.22)`;
      rctx.fillRect(x, y, 2, 2);
    }
    // Double yellow line
    rctx.fillStyle = '#f5b727';
    rctx.fillRect(244, 0, 7, 512);
    rctx.fillRect(261, 0, 7, 512);
    // Dashed white lane lines
    rctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
    for (let y = 0; y < 512; y += 64) {
      rctx.fillRect(118, y + 8, 6, 36);
      rctx.fillRect(388, y + 8, 6, 36);
    }
  }
  const road = finalizeTexture(rc, maxAnisotropy, 1, 6, true);

  // 2. Sidewalk paving texture
  const [sc, sctx] = makeCanvas(256, 256);
  sctx.fillStyle = theme === 'european' ? '#3d414d' : '#313744';
  sctx.fillRect(0, 0, 256, 256);
  sctx.strokeStyle = theme === 'european' ? 'rgba(15, 23, 42, 0.5)' : 'rgba(15, 23, 42, 0.45)';
  sctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    sctx.beginPath();
    sctx.moveTo(i, 0);
    sctx.lineTo(i, 256);
    sctx.stroke();
    sctx.beginPath();
    sctx.moveTo(0, i);
    sctx.lineTo(256, i);
    sctx.stroke();
  }
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const tint = ((r * 13 + c * 29) % 14) - 7;
      sctx.fillStyle = `rgba(${110 + tint}, ${114 + tint}, ${126 + tint}, 0.14)`;
      sctx.fillRect(c * 32 + 2, r * 32 + 2, 28, 28);
    }
  }
  const sidewalk = finalizeTexture(sc, maxAnisotropy, 6, 12, true);

  // 3. Building facade textures
  const facadePalettes =
    theme === 'european'
      ? [
          { base: '#6e5c52', trim: '#4b3d35', lit: '#ffd89c' },
          { base: '#7c6a57', trim: '#534639', lit: '#ffe4b5' },
          { base: '#4a5568', trim: '#323a47', lit: '#fde68a' },
          { base: '#73534a', trim: '#4f3731', lit: '#ffcb80' },
        ]
      : [
          { base: '#252f44', trim: '#192233', lit: '#bae6fd' },
          { base: '#2c3340', trim: '#1e242e', lit: '#fef3c7' },
          { base: '#1e293b', trim: '#0f172a', lit: '#93c5fd' },
          { base: '#30394a', trim: '#202633', lit: '#fde68a' },
        ];

  const buildingFacades = facadePalettes.map((pal, idx) => {
    const [fc, fctx] = makeCanvas(256, 512);
    fctx.fillStyle = pal.base;
    fctx.fillRect(0, 0, 256, 512);

    // Subtle horizontal masonry/floor bands
    fctx.fillStyle = pal.trim;
    const floors = theme === 'european' ? 5 : 10;
    const floorH = 512 / floors;
    for (let f = 0; f < floors; f++) {
      fctx.fillRect(0, f * floorH, 256, 4);
      const cols = theme === 'european' ? 4 : 6;
      const winW = theme === 'european' ? 36 : 26;
      const winH = floorH * (theme === 'european' ? 0.56 : 0.58);
      const spacing = 256 / cols;

      for (let c = 0; c < cols; c++) {
        const wx = c * spacing + (spacing - winW) / 2;
        const wy = f * floorH + (floorH - winH) / 2 + 2;
        const hash = (idx * 37 + f * 19 + c * 11) % 10;
        const isLit = hash < (theme === 'european' ? 5 : 6);
        fctx.fillStyle = isLit ? pal.lit : '#141c2b';
        fctx.fillRect(wx, wy, winW, winH);
        // Window frame
        fctx.strokeStyle = pal.trim;
        fctx.lineWidth = 2;
        fctx.strokeRect(wx, wy, winW, winH);
        if (theme === 'european') {
          fctx.beginPath();
          fctx.moveTo(wx + winW / 2, wy);
          fctx.lineTo(wx + winW / 2, wy + winH);
          fctx.stroke();
        }
      }
      fctx.fillStyle = pal.trim;
    }

    // Storefront base band
    fctx.fillStyle = '#18202c';
    fctx.fillRect(0, 448, 256, 64);
    fctx.fillStyle = idx % 2 === 0 ? '#f59e0b' : '#38bdf8';
    fctx.globalAlpha = 0.25;
    fctx.fillRect(18, 462, 92, 42);
    fctx.fillRect(146, 462, 92, 42);
    fctx.globalAlpha = 1;

    return finalizeTexture(fc, maxAnisotropy, 1, 1, true);
  });

  // 4. Illuminated Billboards (especially for NY Times Square)
  const billboardSpecs = [
    { bg: '#0e2240', accent: '#06b6d4', title: 'GigMiasto', sub: 'PRACA NA JUŻ · LIVE' },
    { bg: '#2b1810', accent: '#f59e0b', title: 'ZLECENIA 24H', sub: 'BEZ POŚREDNIKÓW' },
    { bg: '#10242c', accent: '#10b981', title: 'LIVE TRANSLATE', sub: 'PL · EN · DE · ES' },
    { bg: '#1c1836', accent: '#38bdf8', title: 'TIMES SQUARE', sub: 'NOWY JORK HUB' },
  ];

  const billboards = billboardSpecs.map((spec) => {
    const [bc, bctx] = makeCanvas(512, 256);
    const grad = bctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, spec.bg);
    grad.addColorStop(1, '#090e1a');
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, 512, 256);
    bctx.strokeStyle = spec.accent;
    bctx.lineWidth = 8;
    bctx.strokeRect(10, 10, 492, 236);
    bctx.fillStyle = spec.accent;
    bctx.fillRect(36, 46, 120, 8);
    bctx.fillStyle = '#f8fafc';
    bctx.font = 'bold 54px "Plus Jakarta Sans", Arial, sans-serif';
    bctx.fillText(spec.title, 36, 134);
    bctx.fillStyle = spec.accent;
    bctx.font = '600 28px "Plus Jakarta Sans", Arial, sans-serif';
    bctx.fillText(spec.sub, 36, 188);
    return finalizeTexture(bc, maxAnisotropy, 1, 1, true);
  });

  // 5. Soft radial contact shadow
  const [cc, cctx] = makeCanvas(128, 128);
  const cgrad = cctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  cgrad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  cgrad.addColorStop(0.6, 'rgba(0, 0, 0, 0.28)');
  cgrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  cctx.fillStyle = cgrad;
  cctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(cc);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 6. Ornate European Market Square (Rynek) cobblestone mosaic texture
  const [pc, pctx] = makeCanvas(512, 512);
  pctx.fillStyle = theme === 'european' ? '#4a433e' : '#2f3545';
  pctx.fillRect(0, 0, 512, 512);

  // Diagonal warm/cool stone pattern
  const tile = 32;
  for (let y = 0; y < 512; y += tile) {
    for (let x = 0; x < 512; x += tile) {
      const ix = x / tile;
      const iy = y / tile;
      const checker = (ix + iy) % 2 === 0;
      const jitter = ((ix * 17 + iy * 29) % 16) - 8;
      if (theme === 'european') {
        const r = (checker ? 108 : 84) + jitter;
        const g = (checker ? 98 : 78) + jitter;
        const b = (checker ? 88 : 74) + jitter;
        pctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      } else {
        const r = (checker ? 68 : 54) + jitter;
        const g = (checker ? 76 : 62) + jitter;
        const b = (checker ? 92 : 76) + jitter;
        pctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      }
      pctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
    }
  }

  // Subtle decorative inset border frame
  pctx.strokeStyle = theme === 'european' ? 'rgba(217, 198, 170, 0.35)' : 'rgba(56, 189, 248, 0.25)';
  pctx.lineWidth = 10;
  pctx.strokeRect(20, 20, 472, 472);

  // Center rosette ring
  pctx.strokeStyle = theme === 'european' ? 'rgba(245, 222, 179, 0.28)' : 'rgba(34, 211, 238, 0.28)';
  pctx.lineWidth = 8;
  pctx.beginPath();
  pctx.arc(256, 256, 140, 0, Math.PI * 2);
  pctx.stroke();

  const rynekPlaza = finalizeTexture(pc, maxAnisotropy, 1, 1, true);

  return { road, sidewalk, rynekPlaza, buildingFacades, billboards, contactShadow };
}

/** Composite multi-part vehicle (sedan or NYC yellow taxi) */
export function buildVehicleMesh(options: {
  color: number;
  isTaxi?: boolean;
  contactShadow: THREE.CanvasTexture;
}): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: options.color,
    metalness: 0.45,
    roughness: 0.28,
    clearcoat: 0.85,
    clearcoatRoughness: 0.15,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x162436,
    metalness: 0.8,
    roughness: 0.12,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.82, metalness: 0.15 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.85 });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffe4a0,
    emissiveIntensity: 2.2,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 2.4,
  });

  // Lower chassis
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.52, 3.8), bodyMat);
  lower.position.y = 0.52;
  lower.castShadow = true;
  lower.receiveShadow = true;
  group.add(lower);

  // Upper cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.5, 1.95), bodyMat);
  cabin.position.set(0, 0.98, -0.18);
  cabin.castShadow = true;
  group.add(cabin);

  // Windshield & rear glass
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.38, 2.02), glassMat);
  windshield.position.set(0, 0.96, -0.18);
  group.add(windshield);

  // Bumpers
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 0.24), darkMat);
  frontBumper.position.set(0, 0.34, 1.88);
  group.add(frontBumper);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 0.24), darkMat);
  rearBumper.position.set(0, 0.34, -1.88);
  group.add(rearBumper);

  // Wheels + rims
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.26, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const wheelCoords = [
    [-0.86, 0.32, 1.15],
    [0.86, 0.32, 1.15],
    [-0.86, 0.32, -1.15],
    [0.86, 0.32, -1.15],
  ];
  for (const [x, y, z] of wheelCoords) {
    const w = new THREE.Mesh(wheelGeo, darkMat);
    w.position.set(x, y, z);
    group.add(w);
    const r = new THREE.Mesh(rimGeo, rimMat);
    r.position.set(x, y, z);
    group.add(r);
  }

  // Headlights & Taillights
  for (const sx of [-0.58, 0.58]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), headMat);
    hl.position.set(sx, 0.58, 1.9);
    group.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), tailMat);
    tl.position.set(sx, 0.6, -1.9);
    group.add(tl);
  }

  // Taxi roof sign
  if (options.isTaxi) {
    const taxiSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.18, 0.28),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfbbf24,
        emissiveIntensity: 1.8,
      }),
    );
    taxiSign.position.set(0, 1.32, -0.1);
    group.add(taxiSign);
  }

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 4.7),
    new THREE.MeshBasicMaterial({
      map: options.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  return group;
}

/** Composite multi-part walking avatar grounded at y = 0 */
export function buildAvatarMesh(options: {
  shirtColor: string;
  hairColor: string;
  accentColor: string;
  hasCap?: boolean;
  hasGlasses?: boolean;
  isPlayer?: boolean;
  contactShadow: THREE.CanvasTexture;
}): {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
} {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.68, metalness: 0 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: options.shirtColor, roughness: 0.62, metalness: 0.05 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: options.hairColor, roughness: 0.8, metalness: 0.05 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55, metalness: 0.1 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: options.accentColor,
    emissive: options.accentColor,
    emissiveIntensity: options.isPlayer ? 1.2 : 0.45,
    roughness: 0.35,
  });

  // Glowing ground ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.56, 32),
    new THREE.MeshBasicMaterial({
      color: options.isPlayer ? '#06b6d4' : options.accentColor,
      transparent: true,
      opacity: options.isPlayer ? 0.9 : 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  group.add(ring);

  // Contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 1.3),
    new THREE.MeshBasicMaterial({
      map: options.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // Legs
  const legGeo = new THREE.BoxGeometry(0.18, 0.68, 0.2);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.13, 0.38, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.13, 0.38, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  // Shoes attached to legs
  const shoeGeo = new THREE.BoxGeometry(0.2, 0.1, 0.3);
  const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
  leftShoe.position.set(0, -0.34, 0.05);
  leftLeg.add(leftShoe);
  const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rightShoe.position.set(0, -0.34, 0.05);
  rightLeg.add(rightShoe);

  // Torso jacket
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.64, 0.28), shirtMat);
  torso.position.y = 1.02;
  torso.castShadow = true;
  group.add(torso);

  // Accent chest strip / badge
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.03), accentMat);
  stripe.position.set(0, 1.04, 0.145);
  group.add(stripe);

  // Arms
  const armGeo = new THREE.BoxGeometry(0.14, 0.56, 0.16);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.34, 1.02, 0);
  leftArm.castShadow = true;
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.34, 1.02, 0);
  rightArm.castShadow = true;
  group.add(rightArm);

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.36), skinMat);
  head.position.y = 1.56;
  head.castShadow = true;
  group.add(head);

  // Hair / Cap
  if (options.hasCap) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.14, 0.4), hairMat);
    cap.position.set(0, 1.74, 0.01);
    group.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.2), accentMat);
    brim.position.set(0, 1.69, 0.24);
    group.add(brim);
  } else {
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.4), hairMat);
    hair.position.set(0, 1.72, -0.02);
    group.add(hair);
  }

  // Glasses
  if (options.hasGlasses) {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.7 });
    const gBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.05), frameMat);
    gBar.position.set(0, 1.57, 0.19);
    group.add(gBar);
  }

  return { group, leftLeg, rightLeg, leftArm, rightArm };
}

/** Composite street lamp with warm emissive globe */
export function buildStreetLamp(): THREE.Group {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.35 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff7ed,
    emissive: 0xffc878,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.32, 8), poleMat);
  base.position.y = 0.16;
  group.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.4, 8), poleMat);
  pole.position.y = 2.4;
  pole.castShadow = true;
  group.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.08), poleMat);
  arm.position.set(0.28, 4.5, 0);
  group.add(arm);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), bulbMat);
  lamp.position.set(0.56, 4.38, 0);
  group.add(lamp);

  return group;
}

/** Composite stylized urban tree */
export function buildTree(): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3621, roughness: 0.92, metalness: 0 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x1f5c3f, roughness: 0.8, metalness: 0 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x2d7a53, roughness: 0.75, metalness: 0 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.9, 8), trunkMat);
  trunk.position.y = 0.95;
  trunk.castShadow = true;
  group.add(trunk);

  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), leafMat1);
  c1.position.y = 2.3;
  c1.castShadow = true;
  group.add(c1);

  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), leafMat2);
  c2.position.set(0.35, 2.9, 0.2);
  c2.castShadow = true;
  group.add(c2);

  return group;
}

/** Composite traffic signal pole for NYC */
export function buildTrafficLight(): THREE.Group {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b323d, metalness: 0.7, roughness: 0.4 });
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.88, 0.28), poleMat);
  housing.position.set(0, 4.2, 0);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.5, 8), poleMat);
  pole.position.y = 2.25;
  group.add(pole);
  group.add(housing);

  const colors = [0xef4444, 0xf59e0b, 0x10b981];
  colors.forEach((col, i) => {
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.085, 12),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: i === 2 ? 2.4 : 0.7 }),
    );
    lens.position.set(0, 4.46 - i * 0.26, 0.145);
    group.add(lens);
  });

  return group;
}

/** Composite animated town square (Rynek) fountain with rising water jets */
export function buildFountainMesh(): {
  group: THREE.Group;
  waterMat: THREE.MeshPhysicalMaterial;
  drops: { mesh: THREE.Mesh; angle: number; speed: number; offset: number; radius: number }[];
  ringMesh: THREE.Mesh;
} {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.78,
    metalness: 0.08,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x6b7280,
    roughness: 0.85,
    metalness: 0.05,
  });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.15,
    transmission: 0.25,
    transparent: true,
    opacity: 0.88,
  });

  // Outer octagonal step plinth
  const step = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.05, 0.22, 12), darkStoneMat);
  step.position.y = 0.11;
  step.receiveShadow = true;
  step.castShadow = true;
  group.add(step);

  // Outer basin rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.28, 12, 24), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.44;
  rim.castShadow = true;
  rim.receiveShadow = true;
  group.add(rim);

  // Basin wall
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.46, 24, 1, true), stoneMat);
  wall.position.y = 0.26;
  group.add(wall);

  // Glowing water surface
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.18, 2.18, 0.08, 28), waterMat);
  water.position.y = 0.42;
  group.add(water);

  // Rippling cyan light ring just above water
  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.02, 32),
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.48;
  group.add(ringMesh);

  // Center pedestal + upper bowl
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 1.45, 12), stoneMat);
  pedestal.position.y = 0.9;
  pedestal.castShadow = true;
  group.add(pedestal);

  const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.35, 0.34, 16), stoneMat);
  upperBowl.position.y = 1.65;
  upperBowl.castShadow = true;
  group.add(upperBowl);

  const upperWater = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.06, 18), waterMat);
  upperWater.position.y = 1.81;
  group.add(upperWater);

  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.55, 10), stoneMat);
  finial.position.y = 2.08;
  group.add(finial);

  // Animated water jet droplets
  const dropGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const dropMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.85,
  });
  const drops: { mesh: THREE.Mesh; angle: number; speed: number; offset: number; radius: number }[] = [];
  for (let i = 0; i < 18; i++) {
    const mesh = new THREE.Mesh(dropGeo, dropMat);
    const angle = (i / 18) * Math.PI * 2;
    const isCenter = i < 6;
    group.add(mesh);
    drops.push({
      mesh,
      angle,
      speed: isCenter ? 1.55 : 1.15,
      offset: (i * 0.17) % 1,
      radius: isCenter ? 0.55 : 1.45,
    });
  }

  return { group, waterMat, drops, ringMesh };
}

/** Outdoor café table with striped umbrella and two chairs */
export function buildCafeSet(umbrellaColor = 0xb91c1c): THREE.Group {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 });
  const tableMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.08 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: umbrellaColor, roughness: 0.75, metalness: 0.02 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.8 });

  // Pole + base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.08, 12), metalMat);
  base.position.y = 0.04;
  group.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.35, 8), metalMat);
  pole.position.y = 1.2;
  group.add(pole);

  // Table top
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 16), tableMat);
  table.position.y = 0.76;
  table.castShadow = true;
  table.receiveShadow = true;
  group.add(table);

  // Umbrella canopy
  const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.52, 8), canopyMat);
  umbrella.position.y = 2.38;
  umbrella.castShadow = true;
  group.add(umbrella);

  // Two chairs
  for (const side of [-1, 1]) {
    const chair = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.38), woodMat);
    seat.position.y = 0.44;
    chair.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.05), woodMat);
    back.position.set(0, 0.62, side * 0.16);
    chair.add(back);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.44, 0.3), metalMat);
    leg.position.y = 0.22;
    chair.add(leg);
    chair.position.set(0, 0, side * 0.82);
    group.add(chair);
  }

  return group;
}

/** Wooden park bench for strolling around the Rynek */
export function buildBench(): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a25, roughness: 0.82 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.38 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.09, 0.48), woodMat);
  seat.position.y = 0.46;
  seat.castShadow = true;
  group.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.38, 0.08), woodMat);
  back.position.set(0, 0.74, -0.2);
  back.rotation.x = -0.15;
  back.castShadow = true;
  group.add(back);

  for (const sx of [-0.66, 0.66]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.44), ironMat);
    leg.position.set(sx, 0.23, 0);
    group.add(leg);
  }

  return group;
}

/** Historic Polish Ratusz / Clock Tower overlooking the Rynek */
export function buildClockTower(isMetropolis = false): {
  group: THREE.Group;
  dialMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const bodyColor = isMetropolis ? 0x1e293b : 0x7c513e;
  const trimColor = isMetropolis ? 0x334155 : 0xd6c7b2;
  const roofColor = isMetropolis ? 0x0f172a : 0x1e4e4a;

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.78, metalness: isMetropolis ? 0.45 : 0.05 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.72, metalness: isMetropolis ? 0.5 : 0.05 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.6, metalness: 0.25 });

  // Main town hall base
  const hall = new THREE.Mesh(new THREE.BoxGeometry(11.5, 6.2, 5.4), bodyMat);
  hall.position.y = 3.1;
  hall.castShadow = true;
  hall.receiveShadow = true;
  group.add(hall);

  // Base cornice trim
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(12.1, 0.45, 5.9), trimMat);
  cornice.position.y = 6.2;
  group.add(cornice);

  // Central tower shaft
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(3.8, 12.6, 3.8), bodyMat);
  shaft.position.y = 9.5;
  shaft.castShadow = true;
  group.add(shaft);

  // Clock tower top balcony collar
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.55, 4.4), trimMat);
  balcony.position.y = 15.6;
  group.add(balcony);

  // Illuminated clock dial canvas texture
  const [cc, cctx] = makeCanvas(256, 256);
  cctx.fillStyle = '#0f172a';
  cctx.fillRect(0, 0, 256, 256);
  cctx.fillStyle = '#fef3c7';
  cctx.beginPath();
  cctx.arc(128, 128, 112, 0, Math.PI * 2);
  cctx.fill();
  cctx.strokeStyle = '#92400e';
  cctx.lineWidth = 10;
  cctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    cctx.fillStyle = '#1e293b';
    cctx.beginPath();
    cctx.arc(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86, i % 3 === 0 ? 7 : 4, 0, Math.PI * 2);
    cctx.fill();
  }
  // Clock hands (~18:10 dusk)
  cctx.strokeStyle = '#0f172a';
  cctx.lineWidth = 10;
  cctx.lineCap = 'round';
  cctx.beginPath();
  cctx.moveTo(128, 128);
  cctx.lineTo(128, 66);
  cctx.stroke();
  cctx.lineWidth = 7;
  cctx.beginPath();
  cctx.moveTo(128, 128);
  cctx.lineTo(176, 102);
  cctx.stroke();

  const dialTex = new THREE.CanvasTexture(cc);
  dialTex.colorSpace = THREE.SRGBColorSpace;

  const dialMat = new THREE.MeshStandardMaterial({
    map: dialTex,
    emissive: 0xfde68a,
    emissiveMap: dialTex,
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });

  const dial = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), dialMat);
  dial.position.set(0, 13.5, 1.93);
  group.add(dial);

  // Spire roof
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.65, 5.4, 4), roofMat);
  spire.position.y = 18.5;
  spire.rotation.y = Math.PI / 4;
  group.add(spire);

  // Subtle cyan/gold top finial orb
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 10),
    new THREE.MeshBasicMaterial({ color: isMetropolis ? 0x38bdf8 : 0xfbbf24 }),
  );
  orb.position.y = 21.35;
  group.add(orb);

  return { group, dialMat };
}

/** Double-globe historic Rynek lantern whose glow updates dynamically with time-of-day */
export function buildRynekLamp(): {
  group: THREE.Group;
  bulbMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.32 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xffc878,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.42, 8), poleMat);
  base.position.y = 0.21;
  group.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.1, 8), poleMat);
  pole.position.y = 2.3;
  pole.castShadow = true;
  group.add(pole);

  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 0.07), poleMat);
  bar.position.y = 4.25;
  group.add(bar);

  for (const sx of [-0.48, 0.48]) {
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), bulbMat);
    globe.position.set(sx, 4.42, 0);
    group.add(globe);
  }

  return { group, bulbMat };
}

