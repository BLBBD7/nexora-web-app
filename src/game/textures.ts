import * as THREE from 'three';

function applyAnisotropy(tex: THREE.Texture, renderer: THREE.WebGLRenderer, isColor = true): THREE.Texture {
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTextures {
  asphalt: THREE.CanvasTexture;
  wetAsphaltRoughness: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  crate: THREE.CanvasTexture;
  roadStripe: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  buildingWindows: THREE.CanvasTexture[];
  buildingEmissives: THREE.CanvasTexture[];
  billboards: THREE.CanvasTexture[];
  helipad: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  toonGradient: THREE.DataTexture;
  energyGrid: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextures {
  const disposable: THREE.Texture[] = [];

  // 1. Dark wet-asphalt base texture
  const asphaltCanvas = document.createElement('canvas');
  asphaltCanvas.width = 512;
  asphaltCanvas.height = 512;
  const actx = asphaltCanvas.getContext('2d')!;
  actx.fillStyle = '#181e29';
  actx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12000; i += 1) {
    const v = 18 + Math.floor(Math.random() * 22);
    actx.fillStyle = `rgb(${v},${v + 3},${v + 9})`;
    actx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const asphalt = new THREE.CanvasTexture(asphaltCanvas);
  asphalt.wrapS = THREE.RepeatWrapping;
  asphalt.wrapT = THREE.RepeatWrapping;
  asphalt.repeat.set(16, 16);
  applyAnisotropy(asphalt, renderer, true);
  disposable.push(asphalt);

  // 1b. Wet-asphalt puddle roughness map (dark = mirror puddle, bright = damp aggregate)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const rgCtx = roughCanvas.getContext('2d')!;
  rgCtx.fillStyle = '#b4b4b4';
  rgCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 36; i += 1) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    const rad = 28 + Math.random() * 75;
    const g = rgCtx.createRadialGradient(px, py, 6, px, py, rad);
    g.addColorStop(0, 'rgba(18, 18, 18, 0.92)');
    g.addColorStop(0.55, 'rgba(42, 42, 42, 0.72)');
    g.addColorStop(1, 'rgba(180, 180, 180, 0)');
    rgCtx.fillStyle = g;
    rgCtx.beginPath();
    rgCtx.arc(px, py, rad, 0, Math.PI * 2);
    rgCtx.fill();
  }
  const wetAsphaltRoughness = new THREE.CanvasTexture(roughCanvas);
  wetAsphaltRoughness.wrapS = THREE.RepeatWrapping;
  wetAsphaltRoughness.wrapT = THREE.RepeatWrapping;
  wetAsphaltRoughness.repeat.set(10, 10);
  applyAnisotropy(wetAsphaltRoughness, renderer, false);
  disposable.push(wetAsphaltRoughness);

  // 2. Sidewalk & plaza tile grid with subtle metallic bevels
  const sideCanvas = document.createElement('canvas');
  sideCanvas.width = 256;
  sideCanvas.height = 256;
  const sctx = sideCanvas.getContext('2d')!;
  sctx.fillStyle = '#293245';
  sctx.fillRect(0, 0, 256, 256);
  sctx.strokeStyle = 'rgba(10, 15, 28, 0.65)';
  sctx.lineWidth = 4;
  for (let i = 0; i <= 256; i += 64) {
    sctx.beginPath();
    sctx.moveTo(i, 0);
    sctx.lineTo(i, 256);
    sctx.stroke();
    sctx.beginPath();
    sctx.moveTo(0, i);
    sctx.lineTo(256, i);
    sctx.stroke();
    sctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    sctx.lineWidth = 1;
    sctx.beginPath();
    sctx.moveTo(i + 3, 0);
    sctx.lineTo(i + 3, 256);
    sctx.stroke();
    sctx.strokeStyle = 'rgba(10, 15, 28, 0.65)';
    sctx.lineWidth = 4;
  }
  for (let i = 0; i < 1800; i += 1) {
    sctx.fillStyle = 'rgba(255,255,255,0.035)';
    sctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const sidewalk = new THREE.CanvasTexture(sideCanvas);
  sidewalk.wrapS = THREE.RepeatWrapping;
  sidewalk.wrapT = THREE.RepeatWrapping;
  sidewalk.repeat.set(4, 4);
  applyAnisotropy(sidewalk, renderer, true);
  disposable.push(sidewalk);

  // 3. Road stripe texture (crisp wet highway with lane markers & subtle cyan edge light ticks)
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 256;
  roadCanvas.height = 256;
  const rctx = roadCanvas.getContext('2d')!;
  rctx.fillStyle = '#151b26';
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i += 1) {
    const v = 16 + Math.floor(Math.random() * 18);
    rctx.fillStyle = `rgb(${v},${v + 2},${v + 7})`;
    rctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  // Subtle tire wear lanes
  rctx.fillStyle = 'rgba(0,0,0,0.28)';
  rctx.fillRect(42, 0, 22, 256);
  rctx.fillRect(88, 0, 22, 256);
  rctx.fillRect(146, 0, 22, 256);
  rctx.fillRect(192, 0, 22, 256);
  // Center dashed amber stripes
  rctx.fillStyle = '#fbbf24';
  for (let y = 10; y < 256; y += 64) {
    rctx.fillRect(123, y, 10, 36);
  }
  // Outer lane borders + reflectors
  rctx.fillStyle = 'rgba(226, 232, 240, 0.48)';
  rctx.fillRect(8, 0, 5, 256);
  rctx.fillRect(243, 0, 5, 256);
  rctx.fillStyle = '#22d3ee';
  for (let y = 16; y < 256; y += 64) {
    rctx.fillRect(15, y, 4, 14);
    rctx.fillRect(237, y, 4, 14);
  }
  const roadStripe = new THREE.CanvasTexture(roadCanvas);
  roadStripe.wrapS = THREE.RepeatWrapping;
  roadStripe.wrapT = THREE.RepeatWrapping;
  roadStripe.repeat.set(1, 14);
  applyAnisotropy(roadStripe, renderer, true);
  disposable.push(roadStripe);

  // 4. Supply Crate texture (reinforced tactical crate)
  const crateCanvas = document.createElement('canvas');
  crateCanvas.width = 256;
  crateCanvas.height = 256;
  const cctx = crateCanvas.getContext('2d')!;
  cctx.fillStyle = '#92400e';
  cctx.fillRect(0, 0, 256, 256);
  cctx.fillStyle = '#d97706';
  for (let y = 16; y < 240; y += 44) {
    cctx.fillRect(20, y, 216, 36);
  }
  cctx.strokeStyle = '#451a03';
  cctx.lineWidth = 18;
  cctx.strokeRect(9, 9, 238, 238);
  cctx.beginPath();
  cctx.moveTo(20, 20);
  cctx.lineTo(236, 236);
  cctx.moveTo(236, 20);
  cctx.lineTo(20, 236);
  cctx.stroke();
  cctx.fillStyle = '#fbbf24';
  cctx.fillRect(82, 106, 92, 44);
  cctx.fillStyle = '#0f172a';
  cctx.font = 'bold 20px sans-serif';
  cctx.textAlign = 'center';
  cctx.textBaseline = 'middle';
  cctx.fillText('SUPPLY', 128, 128);
  const crate = new THREE.CanvasTexture(crateCanvas);
  applyAnisotropy(crate, renderer, true);
  disposable.push(crate);

  // 5. Soft contact shadow radial gradient
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shctx = shadowCanvas.getContext('2d')!;
  const grad = shctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shctx.fillStyle = grad;
  shctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  applyAnisotropy(contactShadow, renderer, true);
  disposable.push(contactShadow);

  // 6. Next-gen glowing skyscraper window facades (4 palettes + emissive masks)
  const buildingPalettes = [
    { wall: '#172133', litA: '#38bdf8', litB: '#e0f2fe', off: '#0b1220', strip: '#06b6d4' },
    { wall: '#221d36', litA: '#fbbf24', litB: '#f472b6', off: '#0e0c1f', strip: '#ec4899' },
    { wall: '#14242f', litA: '#34d399', litB: '#fef3c7', off: '#09131b', strip: '#10b981' },
    { wall: '#1e1b3a', litA: '#a78bfa', litB: '#38bdf8', off: '#0c0b1d', strip: '#8b5cf6' },
  ];
  const buildingWindows: THREE.CanvasTexture[] = [];
  const buildingEmissives: THREE.CanvasTexture[] = [];

  buildingPalettes.forEach((pal) => {
    const wc = document.createElement('canvas');
    wc.width = 256;
    wc.height = 512;
    const wctx = wc.getContext('2d')!;
    const ec = document.createElement('canvas');
    ec.width = 256;
    ec.height = 512;
    const ectx = ec.getContext('2d')!;

    wctx.fillStyle = pal.wall;
    wctx.fillRect(0, 0, 256, 512);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, 256, 512);

    const cols = 6;
    const rows = 18;
    const padX = 9;
    const padY = 8;
    const cellW = 256 / cols;
    const cellH = 512 / rows;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = c * cellW + padX * 0.5;
        const y = r * cellH + padY * 0.5;
        const w = cellW - padX;
        const h = cellH - padY;
        const rng = Math.random();
        if (rng > 0.36) {
          const litColor = rng > 0.72 ? pal.litA : pal.litB;
          wctx.fillStyle = litColor;
          ectx.fillStyle = litColor;
          wctx.fillRect(x, y, w, h);
          ectx.fillRect(x, y, w, h);
          // Interior horizontal blind line
          wctx.fillStyle = 'rgba(0,0,0,0.22)';
          wctx.fillRect(x, y + h * 0.52, w, 2);
        } else {
          wctx.fillStyle = pal.off;
          ectx.fillStyle = '#050810';
          wctx.fillRect(x, y, w, h);
          ectx.fillRect(x, y, w, h);
        }
      }
      // Subtle architectural cornice + occasional LED accent stripe
      wctx.fillStyle = r % 6 === 0 ? pal.strip : 'rgba(255,255,255,0.06)';
      wctx.fillRect(0, r * cellH, 256, r % 6 === 0 ? 4 : 2);
      if (r % 6 === 0) {
        ectx.fillStyle = pal.strip;
        ectx.fillRect(0, r * cellH, 256, 3);
      }
    }

    const wt = new THREE.CanvasTexture(wc);
    wt.wrapS = THREE.RepeatWrapping;
    wt.wrapT = THREE.RepeatWrapping;
    applyAnisotropy(wt, renderer, true);
    buildingWindows.push(wt);
    disposable.push(wt);

    const et = new THREE.CanvasTexture(ec);
    et.wrapS = THREE.RepeatWrapping;
    et.wrapT = THREE.RepeatWrapping;
    applyAnisotropy(et, renderer, true);
    buildingEmissives.push(et);
    disposable.push(et);
  });

  // 7. Animated Holographic Billboard textures
  const billboardDefs = [
    { bgA: '#042f46', bgB: '#0891b2', accent: '#67e8f9', title: 'NEXORA', sub: 'BUILD. HUSTLE. RULE.' },
    { bgA: '#3b0764', bgB: '#db2777', accent: '#f9a8d4', title: 'NITRO LABS', sub: 'HYPER DRIFT FX' },
    { bgA: '#451a03', bgB: '#d97706', accent: '#fde68a', title: 'ORAS', sub: 'ELITE ARMORY' },
  ];
  const billboards: THREE.CanvasTexture[] = billboardDefs.map((b) => {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 256;
    const ctx = cv.getContext('2d')!;
    const bg = ctx.createLinearGradient(0, 0, 512, 256);
    bg.addColorStop(0, b.bgA);
    bg.addColorStop(1, b.bgB);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);
    // Scanlines
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let y = 0; y < 256; y += 8) {
      ctx.fillRect(0, y, 512, 2);
    }
    // Glowing frame
    ctx.strokeStyle = b.accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 236);
    // Title
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 66px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.title, 256, 108);
    ctx.fillStyle = b.accent;
    ctx.font = '700 28px sans-serif';
    ctx.fillText(b.sub, 256, 178);
    const tex = new THREE.CanvasTexture(cv);
    applyAnisotropy(tex, renderer, true);
    disposable.push(tex);
    return tex;
  });

  // 8. Rooftop Helipad Texture
  const heliCv = document.createElement('canvas');
  heliCv.width = 256;
  heliCv.height = 256;
  const hctx = heliCv.getContext('2d')!;
  hctx.fillStyle = '#1e293b';
  hctx.fillRect(0, 0, 256, 256);
  hctx.strokeStyle = '#fbbf24';
  hctx.lineWidth = 12;
  hctx.beginPath();
  hctx.arc(128, 128, 92, 0, Math.PI * 2);
  hctx.stroke();
  hctx.strokeStyle = '#22d3ee';
  hctx.lineWidth = 4;
  hctx.beginPath();
  hctx.arc(128, 128, 112, 0, Math.PI * 2);
  hctx.stroke();
  hctx.fillStyle = '#f8fafc';
  hctx.fillRect(82, 66, 20, 124);
  hctx.fillRect(154, 66, 20, 124);
  hctx.fillRect(82, 118, 92, 20);
  const helipad = new THREE.CanvasTexture(heliCv);
  applyAnisotropy(helipad, renderer, true);
  disposable.push(helipad);

  // 9. Soft radial glow sprite (for puddles, muzzle glow, energy halos)
  const glowCv = document.createElement('canvas');
  glowCv.width = 128;
  glowCv.height = 128;
  const glCtx = glowCv.getContext('2d')!;
  const gg = glCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  gg.addColorStop(0, 'rgba(255,255,255,0.95)');
  gg.addColorStop(0.35, 'rgba(255,255,255,0.42)');
  gg.addColorStop(1, 'rgba(255,255,255,0)');
  glCtx.fillStyle = gg;
  glCtx.fillRect(0, 0, 128, 128);
  const glowSprite = new THREE.CanvasTexture(glowCv);
  applyAnisotropy(glowSprite, renderer, true);
  disposable.push(glowSprite);

  // 10. Energy build lattice texture
  const egCanvas = document.createElement('canvas');
  egCanvas.width = 256;
  egCanvas.height = 256;
  const eg = egCanvas.getContext('2d')!;
  eg.fillStyle = 'rgba(255,255,255,0.22)';
  eg.fillRect(0, 0, 256, 256);
  eg.strokeStyle = 'rgba(255,255,255,0.96)';
  eg.lineWidth = 7;
  eg.strokeRect(3, 3, 250, 250);
  eg.lineWidth = 3;
  for (let i = 32; i < 256; i += 32) {
    eg.beginPath();
    eg.moveTo(i, 0);
    eg.lineTo(i, 256);
    eg.stroke();
    eg.beginPath();
    eg.moveTo(0, i);
    eg.lineTo(256, i);
    eg.stroke();
  }
  const energyGrid = new THREE.CanvasTexture(egCanvas);
  applyAnisotropy(energyGrid, renderer, true);
  disposable.push(energyGrid);

  // 11. Toon gradient map (4-step silky cel shading for 2027 stylized avatars)
  const gradData = new Uint8Array([80, 145, 205, 255]);
  const toonGradient = new THREE.DataTexture(gradData, 4, 1, THREE.RedFormat);
  toonGradient.minFilter = THREE.NearestFilter;
  toonGradient.magFilter = THREE.NearestFilter;
  toonGradient.needsUpdate = true;
  disposable.push(toonGradient);

  return {
    asphalt,
    wetAsphaltRoughness,
    sidewalk,
    crate,
    roadStripe,
    contactShadow,
    buildingWindows,
    buildingEmissives,
    billboards,
    helipad,
    glowSprite,
    toonGradient,
    energyGrid,
    dispose: () => disposable.forEach((t) => t.dispose()),
  };
}
