import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Blocks,
  Check,
  Copy,
  Play,
  RotateCw,
  Trash2,
  Undo2,
  UploadCloud,
  X,
} from 'lucide-react';
import { WORLD_GENRE_META, WORLD_PIECE_CATALOG } from '../data/platformCatalog';
import { sanitizeGamertag } from '../utils/moderation';
import type {
  CommunityWorld,
  UserProfile,
  WorldGenre,
  WorldPiece,
  WorldPieceType,
} from '../types/game';

interface WorldBuilderModalProps {
  profile: UserProfile;
  existingWorlds: CommunityWorld[];
  onPublishWorld: (world: CommunityWorld) => void;
  onPlayWorld: (world: CommunityWorld) => void;
  onPlaySfx?: (kind: 'click' | 'build' | 'boost' | 'coin' | 'victory' | 'hit') => void;
  onClose: () => void;
}

const PALETTE_SWATCHES = ['#22d3ee', '#f43f5e', '#10b981', '#f59e0b', '#a855f7', '#eab308', '#ef4444'];

function makeStarterPieces(genre: WorldGenre): WorldPiece[] {
  if (genre === 'stunt') {
    return [
      { id: 'w_1', type: 'speed_pad', x: 0, y: 0, z: -8, rotY: 0, color: '#f59e0b' },
      { id: 'w_2', type: 'ramp', x: 0, y: 0, z: -16, rotY: 0, color: '#0ea5e9' },
      { id: 'w_3', type: 'laser_hoop', x: 0, y: 2.2, z: -24, rotY: 0, color: '#f43f5e' },
      { id: 'w_4', type: 'speed_pad', x: 0, y: 0, z: -32, rotY: 0, color: '#f59e0b' },
      { id: 'w_5', type: 'trophy_portal', x: 0, y: 0, z: -40, rotY: 0, color: '#eab308' },
    ];
  }
  if (genre === 'tag') {
    return [
      { id: 'w_1', type: 'scenery_arch', x: 0, y: 0, z: -8, rotY: 0, color: '#ec4899' },
      { id: 'w_2', type: 'lava_floor', x: 0, y: 0, z: -16, rotY: 0, color: '#ef4444' },
      { id: 'w_3', type: 'bounce_pad', x: -6, y: 0, z: -16, rotY: 0, color: '#a855f7' },
      { id: 'w_4', type: 'laser_hoop', x: 0, y: 1.5, z: -24, rotY: 0, color: '#f43f5e' },
      { id: 'w_5', type: 'checkpoint', x: 6, y: 0, z: -28, rotY: 0, color: '#38bdf8' },
      { id: 'w_6', type: 'trophy_portal', x: 0, y: 0, z: -36, rotY: 0, color: '#eab308' },
    ];
  }
  if (genre === 'hangout') {
    return [
      { id: 'w_1', type: 'scenery_tree', x: -8, y: 0, z: -12, rotY: 0, color: '#22c55e' },
      { id: 'w_2', type: 'scenery_tree', x: 8, y: 0, z: -12, rotY: 0, color: '#22c55e' },
      { id: 'w_3', type: 'scenery_arch', x: 0, y: 0, z: -16, rotY: 0, color: '#ec4899' },
      { id: 'w_4', type: 'bounce_pad', x: -6, y: 0, z: -22, rotY: 0, color: '#a855f7' },
      { id: 'w_5', type: 'bounce_pad', x: 6, y: 0, z: -22, rotY: 0, color: '#a855f7' },
      { id: 'w_6', type: 'trophy_portal', x: 0, y: 0, z: -30, rotY: 0, color: '#eab308' },
    ];
  }
  return [
    { id: 'w_1', type: 'platform', x: 0, y: 0, z: -8, rotY: 0, color: '#22d3ee' },
    { id: 'w_2', type: 'lava_floor', x: 0, y: 0, z: -16, rotY: 0, color: '#ef4444' },
    { id: 'w_3', type: 'moving_block', x: 0, y: 1.2, z: -16, rotY: 0, color: '#06b6d4' },
    { id: 'w_4', type: 'bounce_pad', x: 0, y: 0, z: -24, rotY: 0, color: '#a855f7' },
    { id: 'w_5', type: 'laser_hoop', x: 0, y: 2.5, z: -30, rotY: 0, color: '#f43f5e' },
    { id: 'w_6', type: 'trophy_portal', x: 0, y: 0.5, z: -38, rotY: 0, color: '#eab308' },
  ];
}

export function WorldBuilderModal({
  profile,
  onPublishWorld,
  onPlayWorld,
  onPlaySfx,
  onClose,
}: WorldBuilderModalProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const previewGroupRef = useRef<THREE.Group | null>(null);
  const orbitRef = useRef({ yaw: 0.65, pitch: 0.58, dist: 38, dragging: false, lastX: 0, lastY: 0 });
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const [title, setTitle] = useState(`${profile.username.slice(0, 10)}'s Sky Park`);
  const [description, setDescription] = useState('A peaceful creator course built with ramps, pads & portals.');
  const [genre, setGenre] = useState<WorldGenre>('obby');
  const [entryCurrency, setEntryCurrency] = useState<'free' | 'cash' | 'bux'>('free');
  const [entryFee, setEntryFee] = useState(0);
  const [tipJarEnabled, setTipJarEnabled] = useState(true);

  const [selectedType, setSelectedType] = useState<WorldPieceType>('platform');
  const [selectedColor, setSelectedColor] = useState('#22d3ee');
  const [rotStep, setRotStep] = useState(0);
  const [elevation, setElevation] = useState(0);
  const [pieces, setPieces] = useState<WorldPiece[]>(() => makeStarterPieces('obby'));
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Mount interactive Three.js 3D Builder Preview
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const width = Math.max(260, el.clientWidth || 640);
    const height = Math.max(210, el.clientHeight || 280);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1220);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.5, 220);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x1e293b, 1.15);
    const dir = new THREE.DirectionalLight(0xffffff, 0.9);
    dir.position.set(22, 34, 18);
    scene.add(hemi, dir);

    const grid = new THREE.GridHelper(64, 16, 0x22d3ee, 0x1e293b);
    grid.position.set(0, 0, -20);
    scene.add(grid);

    const group = new THREE.Group();
    scene.add(group);
    previewGroupRef.current = group;

    const updateCam = () => {
      const o = orbitRef.current;
      const target = new THREE.Vector3(0, 1.5, -20);
      camera.position.set(
        target.x + Math.sin(o.yaw) * Math.cos(o.pitch) * o.dist,
        target.y + Math.sin(o.pitch) * o.dist,
        target.z + Math.cos(o.yaw) * Math.cos(o.pitch) * o.dist,
      );
      camera.lookAt(target);
    };
    updateCam();

    let raf = 0;
    const t0 = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const t = (performance.now() - t0) * 0.001;
      group.children.forEach((child) => {
        const ud = child.userData as { anim?: string; baseX?: number; phase?: number };
        if (ud.anim === 'moving_block') {
          child.position.x = (ud.baseX ?? 0) + Math.sin(t * 1.8 + (ud.phase ?? 0)) * 3.8;
        } else if (ud.anim === 'laser_hoop') {
          child.rotation.z = t * 1.8;
        } else if (ud.anim === 'trophy_portal') {
          child.rotation.y = Math.sin(t * 1.3) * 0.4;
        }
      });
      updateCam();
      renderer.render(scene, camera);
    };
    loop();

    const onResize = () => {
      if (!el) return;
      const w = Math.max(260, el.clientWidth || 640);
      const h = Math.max(210, el.clientHeight || 280);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  // Rebuild 3D preview meshes when pieces change
  useEffect(() => {
    const group = previewGroupRef.current;
    if (!group) return;
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
    pieces.forEach((p) => {
      const color = new THREE.Color(p.color || '#22d3ee');
      let obj: THREE.Object3D;
      if (p.type === 'block') {
        obj = new THREE.Mesh(
          new THREE.BoxGeometry(3.8, 2.0, 3.8),
          new THREE.MeshStandardMaterial({ color, roughness: 0.45 }),
        );
        obj.position.set(p.x, p.y + 1, p.z);
      } else if (p.type === 'ramp') {
        const g = new THREE.Group();
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(4.5, 0.5, 7),
          new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25 }),
        );
        slab.rotation.x = -0.32;
        slab.position.y = 1.2;
        g.add(slab);
        g.position.set(p.x, p.y, p.z);
        obj = g;
      } else if (p.type === 'speed_pad') {
        obj = new THREE.Mesh(
          new THREE.BoxGeometry(4, 0.22, 5.2),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.8 }),
        );
        obj.position.set(p.x, p.y + 0.11, p.z);
      } else if (p.type === 'bounce_pad') {
        obj = new THREE.Mesh(
          new THREE.CylinderGeometry(1.9, 2.1, 0.45, 16),
          new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0xa855f7, emissiveIntensity: 0.75 }),
        );
        obj.position.set(p.x, p.y + 0.23, p.z);
      } else if (p.type === 'checkpoint') {
        const g = new THREE.Group();
        const r = new THREE.Mesh(
          new THREE.TorusGeometry(2.5, 0.22, 10, 24),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.85 }),
        );
        r.position.y = 2.6;
        g.add(r);
        g.position.set(p.x, p.y, p.z);
        obj = g;
      } else if (p.type === 'scenery_tree') {
        const g = new THREE.Group();
        const t = new THREE.Mesh(
          new THREE.CylinderGeometry(0.3, 0.4, 2.4, 8),
          new THREE.MeshStandardMaterial({ color: 0x78350f }),
        );
        t.position.y = 1.2;
        const c = new THREE.Mesh(
          new THREE.ConeGeometry(1.9, 3.8, 8),
          new THREE.MeshStandardMaterial({ color }),
        );
        c.position.y = 3.8;
        g.add(t, c);
        g.position.set(p.x, p.y, p.z);
        obj = g;
      } else if (p.type === 'scenery_arch') {
        const g = new THREE.Group();
        const a = new THREE.Mesh(
          new THREE.TorusGeometry(3.8, 0.36, 8, 24, Math.PI),
          new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.7 }),
        );
        g.add(a);
        g.position.set(p.x, p.y, p.z);
        obj = g;
      } else if (p.type === 'moving_block') {
        obj = new THREE.Mesh(
          new THREE.BoxGeometry(4.8, 0.85, 4.0),
          new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.6 }),
        );
        obj.position.set(p.x, p.y + 0.45, p.z);
        obj.userData = { anim: 'moving_block', baseX: p.x, phase: Math.abs(p.z * 0.25) };
      } else if (p.type === 'laser_hoop') {
        obj = new THREE.Mesh(
          new THREE.TorusGeometry(2.9, 0.25, 10, 28),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 1.1 }),
        );
        obj.position.set(p.x, p.y + 2.8, p.z);
        obj.userData = { anim: 'laser_hoop' };
      } else if (p.type === 'lava_floor') {
        obj = new THREE.Mesh(
          new THREE.BoxGeometry(7.2, 0.26, 6.2),
          new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xf97316, emissiveIntensity: 0.95 }),
        );
        obj.position.set(p.x, p.y + 0.13, p.z);
      } else if (p.type === 'trophy_portal') {
        const g = new THREE.Group();
        const r = new THREE.Mesh(
          new THREE.TorusGeometry(3.1, 0.4, 12, 28),
          new THREE.MeshStandardMaterial({ color: 0xeab308, emissive: 0xf59e0b, emissiveIntensity: 1.15 }),
        );
        r.position.y = 3.2;
        const star = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.85, 0),
          new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xeab308, emissiveIntensity: 1.1 }),
        );
        star.position.y = 3.2;
        g.add(r, star);
        g.position.set(p.x, p.y, p.z);
        g.userData = { anim: 'trophy_portal' };
        obj = g;
      } else if (p.type === 'goal_portal') {
        const g = new THREE.Group();
        const r = new THREE.Mesh(
          new THREE.TorusGeometry(2.8, 0.35, 10, 24),
          new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1 }),
        );
        r.position.y = 2.9;
        g.add(r);
        g.position.set(p.x, p.y, p.z);
        obj = g;
      } else {
        obj = new THREE.Mesh(
          new THREE.BoxGeometry(4.6, 0.65, 4.6),
          new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.28 }),
        );
        obj.position.set(p.x, p.y + 0.33, p.z);
      }
      obj.rotation.y = p.rotY || 0;
      group.add(obj);
    });
  }, [pieces]);

  const handleOrbitDown = (e: React.PointerEvent<HTMLDivElement>) => {
    orbitRef.current.dragging = true;
    orbitRef.current.lastX = e.clientX;
    orbitRef.current.lastY = e.clientY;
  };
  const handleOrbitMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!orbitRef.current.dragging) return;
    const dx = e.clientX - orbitRef.current.lastX;
    const dy = e.clientY - orbitRef.current.lastY;
    orbitRef.current.lastX = e.clientX;
    orbitRef.current.lastY = e.clientY;
    orbitRef.current.yaw -= dx * 0.008;
    orbitRef.current.pitch = Math.max(0.22, Math.min(1.3, orbitRef.current.pitch + dy * 0.006));
  };
  const handleOrbitUp = () => {
    orbitRef.current.dragging = false;
  };

  const handleAddPieceAtSlot = (x: number, z: number) => {
    const newPiece: WorldPiece = {
      id: `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      type: selectedType,
      x,
      y: elevation,
      z,
      rotY: rotStep * (Math.PI / 2),
      color: selectedColor,
    };
    setPieces((prev) => [...prev.slice(-39), newPiece]);
    onPlaySfx?.(
      selectedType === 'speed_pad' || selectedType === 'bounce_pad'
        ? 'boost'
        : selectedType === 'laser_hoop' || selectedType === 'trophy_portal'
          ? 'coin'
          : 'build',
    );
  };

  const handleQuickAddNext = () => {
    const last = pieces[pieces.length - 1];
    const nextZ = last ? Math.max(-44, last.z - 6) : -8;
    const nextX = last ? ((last.x + 4) > 12 ? -8 : last.x) : 0;
    handleAddPieceAtSlot(nextX, nextZ);
  };

  const buildWorldPayload = (): CommunityWorld => {
    const cleanTitle = sanitizeGamertag(title).slice(0, 26) || 'Custom World';
    const id =
      publishedId ||
      `w_${cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 12)}_${Date.now().toString(36).slice(-4)}`;
    return {
      id,
      title: title.trim().slice(0, 32) || cleanTitle,
      description: description.trim().slice(0, 120) || 'Community created world.',
      genre,
      creatorUid: profile.uid,
      creatorName: profile.username,
      entryFee: entryCurrency === 'free' ? 0 : Math.max(0, Math.min(1000, Math.round(entryFee))),
      entryCurrency,
      tipJarEnabled,
      activePlayers: 1,
      plays: 1,
      revenueEarned: 0,
      pieces,
      createdAt: Date.now(),
    };
  };

  const handlePublish = () => {
    const world = buildWorldPayload();
    setPublishedId(world.id);
    onPlaySfx?.('victory');
    onPublishWorld(world);
  };

  const handleCopyWorldInvite = async () => {
    const id = publishedId || buildWorldPayload().id;
    const url = `${window.location.origin}${window.location.pathname}?world=${encodeURIComponent(id)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  return (
    <div className="screen-overlay-scroll custom-scroll z-50 bg-black/82" onClick={onClose}>
      <div
        className="modal-surface modal-card-auto rounded-2xl w-full max-w-5xl p-4 sm:p-6 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300 shrink-0">
              <Blocks className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-white leading-tight">
                World Studio · 3D Arcade Toy-Box
              </h2>
              <p className="text-xs text-slate-400">
                Spawn Turbo Ramps, Moving Blocks, Laser Hoops, Lava Floors &amp; Trophy Portals ({pieces.length}/40)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live 3D Interactive Canvas */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 space-y-2.5">
            <div
              ref={mountRef}
              onPointerDown={handleOrbitDown}
              onPointerMove={handleOrbitMove}
              onPointerUp={handleOrbitUp}
              onPointerLeave={handleOrbitUp}
              className="w-full h-56 sm:h-64 rounded-xl overflow-hidden border border-cyan-400/35 bg-slate-950 cursor-grab active:cursor-grabbing touch-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>Drag to orbit 3D preview · Tap grid slots below to place pieces</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleQuickAddNext}
                  className="px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold cursor-pointer"
                >
                  + Add Next Piece
                </button>
                <button
                  type="button"
                  onClick={() => setRotStep((r) => (r + 1) % 4)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-200 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>{rotStep * 90}°</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPieces((prev) => prev.slice(0, -1))}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-200 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <Undo2 className="w-3 h-3" />
                  <span>Undo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPieces([])}
                  className="px-2 py-1.5 rounded-lg bg-rose-500/20 text-rose-200 hover:bg-rose-500/30 cursor-pointer"
                  title="Clear all pieces"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Tap Grid Placement Matrix */}
            <div className="p-3 rounded-xl bg-slate-950 border border-white/10 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-slate-300">Tap Grid Slot to Place &ldquo;{selectedType.replace('_', ' ')}&rdquo;</span>
                <label className="flex items-center gap-1.5 text-slate-400">
                  <span>Height: {elevation.toFixed(1)}m</span>
                  <input
                    type="range"
                    min={0}
                    max={6}
                    step={0.5}
                    value={elevation}
                    onChange={(e) => setElevation(Number(e.target.value))}
                    className="w-20 accent-cyan-400"
                  />
                </label>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {[-36, -28, -20, -12].map((z) =>
                  [-12, -6, 0, 6, 12].map((x) => {
                    const hasPiece = pieces.some((p) => Math.abs(p.x - x) < 3 && Math.abs(p.z - z) < 3);
                    return (
                      <button
                        key={`${x}_${z}`}
                        type="button"
                        onClick={() => handleAddPieceAtSlot(x, z)}
                        className={`h-7 rounded text-[10px] font-mono-num border transition-colors cursor-pointer ${
                          hasPiece
                            ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-200 font-bold'
                            : 'bg-slate-900 border-white/8 text-slate-500 hover:border-cyan-400/40 hover:text-white'
                        }`}
                      >
                        {hasPiece ? '●' : `${x},${z}`}
                      </button>
                    );
                  }),
                )}
              </div>
            </div>
          </div>

          {/* Right Controls: Piece Palette + Rule Presets + Publish */}
          <div className="lg:col-span-5 space-y-3">
            {/* Modular Pieces */}
            <div className="p-3 rounded-xl bg-slate-950 border border-white/10 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Modular Pieces
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {WORLD_PIECE_CATALOG.map((item) => {
                  const active = selectedType === item.type;
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => {
                        setSelectedType(item.type);
                        setSelectedColor(item.color);
                      }}
                      className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-400 text-white'
                          : 'bg-slate-900 border-white/8 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                        <span className="text-[10px] font-bold truncate">{item.label}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5 pt-1">
                {PALETTE_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setSelectedColor(hex)}
                    style={{ backgroundColor: hex }}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                      selectedColor === hex ? 'border-white scale-110' : 'border-transparent'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Rules & Metadata */}
            <div className="p-3 rounded-xl bg-slate-950 border border-white/10 space-y-2.5 text-xs">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={32}
                placeholder="World Title"
                className="w-full h-9 px-3 rounded-lg bg-slate-900 border border-white/12 text-white font-semibold focus:outline-none focus:border-cyan-400"
              />
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={120}
                placeholder="Short description..."
                className="w-full h-8 px-3 rounded-lg bg-slate-900 border border-white/12 text-slate-200 focus:outline-none focus:border-cyan-400"
              />
              <div className="grid grid-cols-2 gap-1.5">
                {(['obby', 'stunt', 'hangout', 'tag'] as WorldGenre[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setGenre(g);
                      setPieces(makeStarterPieces(g));
                      onPlaySfx?.('click');
                    }}
                    className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                      genre === g
                        ? 'bg-cyan-500/20 border-cyan-400 text-white'
                        : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {WORLD_GENRE_META[g].label}
                  </button>
                ))}
              </div>

              {/* Creator Monetization */}
              <div className="pt-2 border-t border-white/10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-300">Entry Fee</span>
                  <div className="flex gap-1">
                    {(['free', 'cash', 'bux'] as const).map((cur) => (
                      <button
                        key={cur}
                        type="button"
                        onClick={() => {
                          setEntryCurrency(cur);
                          if (cur === 'free') setEntryFee(0);
                          else if (entryFee === 0) setEntryFee(cur === 'cash' ? 100 : 15);
                        }}
                        className={`px-2 py-1 rounded text-[10px] font-bold uppercase cursor-pointer ${
                          entryCurrency === cur
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {cur}
                      </button>
                    ))}
                  </div>
                </div>
                {entryCurrency !== 'free' && (
                  <input
                    type="number"
                    min={0}
                    max={entryCurrency === 'bux' ? 200 : 1000}
                    value={entryFee}
                    onChange={(e) => setEntryFee(Number(e.target.value) || 0)}
                    className="w-full h-8 px-2.5 rounded-lg bg-slate-900 border border-white/12 font-mono-num text-white"
                  />
                )}
                <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tipJarEnabled}
                    onChange={(e) => setTipJarEnabled(e.target.checked)}
                    className="accent-emerald-400"
                  />
                  <span>Enable Creator Tip Jar (revenue share on plays &amp; tips)</span>
                </label>
              </div>
            </div>

            {/* Publish & Play Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handlePublish}
                className="h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <UploadCloud className="w-4 h-4" />
                <span>{publishedId ? 'Update Published' : 'Publish World'}</span>
              </button>
              <button
                type="button"
                onClick={() => onPlayWorld(buildWorldPayload())}
                className="h-11 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play in 3D</span>
              </button>
            </div>

            {publishedId && (
              <div className="p-2.5 rounded-lg bg-emerald-500/12 border border-emerald-400/40 flex items-center justify-between gap-2 text-[11px] text-emerald-200">
                <span className="truncate">Live on Community Browser!</span>
                <button
                  type="button"
                  onClick={handleCopyWorldInvite}
                  className="px-2 py-1 rounded bg-emerald-500/25 hover:bg-emerald-500/35 text-white font-bold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copiedInvite ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedInvite ? 'Copied' : '?world Link'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
