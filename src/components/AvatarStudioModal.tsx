import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { X, RotateCw, Check } from 'lucide-react';
import { COLOR_SWATCHES, SKIN_SWATCHES } from '../data/catalog';
import { animateAvatarRig, buildAvatarRig, type AvatarRig } from '../game/avatarBuilder';
import type { AuraId, AvatarSettings, AvatarStyleId, EmoteId, HeadgearId } from '../types/game';

interface AvatarStudioModalProps {
  initialAvatar: AvatarSettings;
  onSave: (avatar: AvatarSettings) => void;
  onClose: () => void;
}

const STYLES: Array<{ id: AvatarStyleId; label: string; desc: string }> = [
  { id: 'stylized', label: 'Stylized Cartoon-Realistic', desc: 'Cel-shaded hero proportions with jacket & sneakers' },
  { id: 'blocky', label: 'Classic Blocky', desc: 'Retro modular cube-jointed avatar' },
  { id: 'tactical', label: 'Sleek Realistic', desc: 'Armored metallic shoulders, visor & taller stance' },
  { id: 'custom', label: 'Custom Creator', desc: 'Full height, build, headgear & neon aura tuning' },
];

const HEADGEAR: Array<{ id: HeadgearId; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'fade', label: 'Fade' },
  { id: 'spiky', label: 'Spiky' },
  { id: 'cap', label: 'Cap' },
  { id: 'visor', label: 'Visor' },
  { id: 'helmet', label: 'Helmet' },
  { id: 'crown', label: 'Crown' },
];

const AURAS: Array<{ id: AuraId; label: string; hex: string }> = [
  { id: 'none', label: 'Off', hex: '#334155' },
  { id: 'cyan', label: 'Cyan', hex: '#06b6d4' },
  { id: 'gold', label: 'Gold', hex: '#f59e0b' },
  { id: 'crimson', label: 'Red', hex: '#ef4444' },
  { id: 'emerald', label: 'Green', hex: '#10b981' },
  { id: 'violet', label: 'Violet', hex: '#8b5cf6' },
];

export function AvatarStudioModal({ initialAvatar, onSave, onClose }: AvatarStudioModalProps) {
  const [draft, setDraft] = useState<AvatarSettings>({ ...initialAvatar });
  const [previewEmote, setPreviewEmote] = useState<EmoteId | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<AvatarRig | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const toonRef = useRef<THREE.DataTexture | null>(null);
  const yawRef = useRef(0.35);
  const dragRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });
  const emoteRef = useRef<EmoteId | null>(null);

  useEffect(() => {
    emoteRef.current = previewEmote;
  }, [previewEmote]);

  // Mount isolated 3D turntable canvas
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(el.clientWidth || 360, el.clientHeight || 420);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(42, (el.clientWidth || 360) / Math.max(1, el.clientHeight || 420), 0.1, 40);
    camera.position.set(0, 1.55, 5.2);
    camera.lookAt(0, 1.15, 0);

    const key = new THREE.DirectionalLight(0xfff1dc, 1.8);
    key.position.set(4, 6, 5);
    scene.add(key);
    scene.add(new THREE.HemisphereLight(0x7dd3fc, 0x1e293b, 0.9));
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.0);
    rim.position.set(-4, 4, -4);
    scene.add(rim);

    // Pedestal turntable
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.55, 0.24, 32),
      new THREE.MeshStandardMaterial({ color: 0x141c30, metalness: 0.65, roughness: 0.28 }),
    );
    ped.position.y = -0.12;
    scene.add(ped);
    const pedRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.36, 0.035, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0x06b6d4 }),
    );
    pedRing.rotation.x = Math.PI * 0.5;
    pedRing.position.y = 0.01;
    scene.add(pedRing);

    const gradData = new Uint8Array([90, 175, 255]);
    const toon = new THREE.DataTexture(gradData, 3, 1, THREE.RedFormat);
    toon.minFilter = THREE.NearestFilter;
    toon.magFilter = THREE.NearestFilter;
    toon.needsUpdate = true;
    toonRef.current = toon;

    const initialRig = buildAvatarRig(draft, toon);
    scene.add(initialRig.root);
    rigRef.current = initialRig;

    let rafId = 0;
    const t0 = performance.now();
    const tick = () => {
      const elapsed = (performance.now() - t0) / 1000;
      if (!dragRef.current.active) yawRef.current += 0.008;
      if (rigRef.current) {
        rigRef.current.root.rotation.y = yawRef.current;
        animateAvatarRig(rigRef.current, elapsed, 0, true, emoteRef.current, elapsed % 1.2);
      }
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    const onResize = () => {
      const w = el.clientWidth || 360;
      const h = Math.max(1, el.clientHeight || 420);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      rigRef.current?.dispose();
      toon.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, []);

  // Rebuild 3D rig whenever draft settings change
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (rigRef.current) {
      scene.remove(rigRef.current.root);
      rigRef.current.dispose();
    }
    const next = buildAvatarRig(draft, toonRef.current || undefined);
    next.root.rotation.y = yawRef.current;
    scene.add(next.root);
    rigRef.current = next;
  }, [draft]);

  const update = <K extends keyof AvatarSettings>(key: K, val: AvatarSettings[K]) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <div className="screen-overlay-scroll custom-scroll z-50 bg-black/82">
      <div className="modal-surface modal-card-auto rounded-2xl w-full max-w-5xl flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-white leading-none">Avatar Studio</h2>
            <p className="text-xs text-slate-400 mt-1">Switch between 4 visual styles and drag the character to inspect</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left: 3D Preview Stage */}
          <div className="lg:col-span-5 relative bg-gradient-to-b from-slate-900 to-slate-950 flex flex-col border-b lg:border-b-0 lg:border-r border-white/10">
            <div
              ref={mountRef}
              className="w-full h-56 sm:h-64 lg:h-[420px] cursor-grab active:cursor-grabbing"
              onPointerDown={(e) => {
                dragRef.current = { active: true, lastX: e.clientX };
              }}
              onPointerMove={(e) => {
                if (!dragRef.current.active) return;
                const dx = e.clientX - dragRef.current.lastX;
                dragRef.current.lastX = e.clientX;
                yawRef.current += dx * 0.015;
              }}
              onPointerUp={() => {
                dragRef.current.active = false;
              }}
              onPointerLeave={() => {
                dragRef.current.active = false;
              }}
            />
            <div className="px-4 py-3 flex items-center justify-between gap-2 border-t border-white/8 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <RotateCw className="w-3.5 h-3.5" />
                Drag to rotate
              </span>
              <div className="flex items-center gap-1">
                {(['wave', 'dance', 'salute', 'backflip'] as EmoteId[]).map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setPreviewEmote(previewEmote === em ? null : em)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold capitalize cursor-pointer ${
                      previewEmote === em ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Customizer Controls */}
          <div className="lg:col-span-7 p-4 sm:p-5 space-y-5">
            {/* 4 Avatar Styles */}
            <div>
              <h3 className="text-xs font-semibold text-slate-400 mb-2.5">Visual Style</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => update('style', st.id)}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      draft.style === st.id
                        ? 'bg-cyan-500/15 border-cyan-400'
                        : 'bg-slate-950/75 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="font-display text-sm font-bold text-white">{st.label}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{st.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Sliders for Height & Build */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-400">Height</span>
                  <span className="font-mono-num text-white">{Math.round(draft.height * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.85}
                  max={1.2}
                  step={0.02}
                  value={draft.height}
                  onChange={(e) => update('height', parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-400">Build</span>
                  <span className="font-mono-num text-white">{Math.round(draft.build * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.85}
                  max={1.25}
                  step={0.02}
                  value={draft.build}
                  onChange={(e) => update('build', parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            </div>

            {/* Headgear */}
            <div>
              <h3 className="text-xs font-semibold text-slate-400 mb-2">Hair / Headgear</h3>
              <div className="flex flex-wrap gap-1.5">
                {HEADGEAR.map((hg) => (
                  <button
                    key={hg.id}
                    type="button"
                    onClick={() => update('headgear', hg.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      draft.headgear === hg.id
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : 'bg-slate-950 text-slate-300 border-white/10 hover:text-white'
                    }`}
                  >
                    {hg.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Swatches */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <h3 className="text-xs font-semibold text-slate-400 mb-2">Skin Tone</h3>
                <div className="flex flex-wrap gap-2">
                  {SKIN_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => update('skinColor', hex)}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        draft.skinColor === hex ? 'border-cyan-400 scale-110' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-400 mb-2">Outfit Primary</h3>
                <div className="flex flex-wrap gap-2">
                  {COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => update('primaryColor', hex)}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        draft.primaryColor === hex ? 'border-cyan-400 scale-110' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-400 mb-2">Accent Trim</h3>
                <div className="flex flex-wrap gap-2">
                  {COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => update('accentColor', hex)}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        draft.accentColor === hex ? 'border-white scale-110' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Neon Aura Trail */}
            <div>
              <h3 className="text-xs font-semibold text-slate-400 mb-2">Neon Aura Trail</h3>
              <div className="flex flex-wrap gap-2">
                {AURAS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => update('aura', a.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-2 cursor-pointer ${
                      draft.aura === a.id
                        ? 'bg-slate-800 border-cyan-400 text-white'
                        : 'bg-slate-950 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: a.hex }} />
                    <span>{a.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Save Bar */}
        <div className="px-5 py-3.5 border-t border-white/10 flex items-center justify-end gap-3 bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(draft)}
            className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-sm flex items-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Save &amp; Equip Avatar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
